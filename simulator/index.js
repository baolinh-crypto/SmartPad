// Giả lập đệm SmartPad: đọc 4 cảm biến áp lực (giả), tính tư thế, rung nhắc, gửi lên Firestore.
// Chạy: npm start   (trong thư mục simulator)
//
// Phím điều khiển khi đang chạy:
//   g = ngồi đúng   l = lệch trái   r = lệch phải   f = chồm trước   b = ngả sau
//   e = rời đệm     a = quay lại chế độ tự động     q = thoát
//
// Thời gian được THU NHỎ để thử nhanh: 1 "phút" trong cài đặt của app = TIME_SCALE giây thật
// (mặc định 5). Vd. "Chờ 2 phút trước khi rung lần 1" → đệm giả rung sau 10 giây.

import readline from "node:readline";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, collection, onSnapshot,
  serverTimestamp, Timestamp,
} from "firebase/firestore";

// ---------- 1. Cấu hình từ .env ----------
const env = process.env;
for (const key of ["FIREBASE_API_KEY", "FIREBASE_PROJECT_ID", "FIREBASE_APP_ID", "SIM_EMAIL", "SIM_PASSWORD"]) {
  if (!env[key]) {
    console.error(`Thiếu ${key}: mở file C:\\Projects\\smartpad\\simulator\\.env, điền giá trị sau dấu "=" rồi lưu (Ctrl+S).`);
    process.exit(1);
  }
}
const PAD_ID = env.PAD_ID || "SP-0001";
const INTERVAL_MS = Number(env.INTERVAL_MS) || 3000;
const TIME_SCALE = Number(env.TIME_SCALE) || 5; // giây thật cho mỗi "phút" cài đặt
const BAD_MIN_SEC = 3; // lệch liên tục ≥ 3 giây mới ghi thành một lần ngồi lệch

const app = initializeApp({
  apiKey: env.FIREBASE_API_KEY,
  authDomain: env.FIREBASE_AUTH_DOMAIN,
  projectId: env.FIREBASE_PROJECT_ID,
  appId: env.FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

// ---------- 2. Mô phỏng cảm biến ----------
// Áp lực trung bình (0-100) của 4 cảm biến: fl trước-trái, fr trước-phải, bl sau-trái, br sau-phải
const PROFILES = {
  good:         { fl: 45, fr: 45, bl: 55, br: 55 },
  lean_left:    { fl: 70, fr: 25, bl: 80, br: 30 },
  lean_right:   { fl: 25, fr: 70, bl: 30, br: 80 },
  lean_forward: { fl: 80, fr: 80, bl: 25, br: 25 },
  lean_back:    { fl: 15, fr: 15, bl: 85, br: 85 },
  empty:        { fl: 2,  fr: 1,  bl: 2,  br: 1 },
};
const BAD_POSTURES = ["lean_left", "lean_right", "lean_forward", "lean_back"];
const KEY_TO_POSTURE = { g: "good", l: "lean_left", r: "lean_right", f: "lean_forward", b: "lean_back", e: "empty" };
// Ngưỡng lệch theo độ nhạy trong app: 0 Thấp, 1 Vừa, 2 Cao (cao = nhạy hơn = ngưỡng nhỏ hơn)
const SIDE_THRESHOLD = [0.35, 0.25, 0.18];

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

function readSensors(posture) {
  const p = PROFILES[posture];
  const noise = posture === "empty" ? 1 : 8;
  return {
    fl: clamp(p.fl + rand(-noise, noise)),
    fr: clamp(p.fr + rand(-noise, noise)),
    bl: clamp(p.bl + rand(-noise, noise)),
    br: clamp(p.br + rand(-noise, noise)),
  };
}

// Tỉ lệ dồn lực: leftRight > 0 là dồn sang trái, frontBack > 0 là dồn về trước
function balance({ fl, fr, bl, br }) {
  const total = fl + fr + bl + br || 1;
  return { total, leftRight: (fl + bl - fr - br) / total, frontBack: (fl + fr - bl - br) / total };
}

// Tính tư thế, so với MỐC của con (nếu đã lấy mốc) thay vì so với tuyệt đối
function classify(pressure) {
  const b = balance(pressure);
  if (b.total < 20) return { posture: "empty", deviation: 0 };
  const base = state.baseline ? balance(state.baseline) : { leftRight: 0, frontBack: -0.1 };
  const lr = b.leftRight - base.leftRight;
  const fb = b.frontBack - base.frontBack;
  const t = SIDE_THRESHOLD[state.settings.sensitivity] ?? SIDE_THRESHOLD[1];
  const points = (x) => Math.round(Math.abs(x) * 50); // mức lệch so với mốc, tính bằng "điểm %"
  if (lr > t) return { posture: "lean_left", deviation: points(lr) };
  if (lr < -t) return { posture: "lean_right", deviation: points(lr) };
  if (fb > t) return { posture: "lean_forward", deviation: points(fb) };
  if (fb < -t - 0.1) return { posture: "lean_back", deviation: points(fb) };
  return { posture: "good", deviation: 0 };
}

// ---------- 3. Trạng thái của đệm ----------
const state = {
  uid: null,
  childId: null,
  baseline: null,
  tempMode: "auto",
  settings: { sensitivity: 1, firstBuzzMin: 2, breakAfterMin: 45, vibrate: true },
  lastCommandAt: null,
};
let padRef;
let manual = false;
let scenePosture = "good";
let sceneUntil = 0;
let lastPressure = PROFILES.good;
let temperature = 26;

let bad = null;          // lần lệch đang theo dõi: { posture, since, ref, buzzCount, firstBuzzAt, deviation }
let sessionStart = null; // con bắt đầu ngồi từ lúc nào (null = đang trống)
let breakSent = false;   // đã nhắc nghỉ trong phiên này chưa

// Số lần rung nhắc trước khi báo bố mẹ (gói Basic, giống ALERT_AFTER_BUZZES trong app)
const ALERT_AFTER = 3;
const firstBuzzMs = () => state.settings.firstBuzzMin * TIME_SCALE * 1000;
const breakAfterMs = () => state.settings.breakAfterMin * TIME_SCALE * 1000;
const events = () => collection(db, "pads", PAD_ID, "events");
const clock = () => new Date().toLocaleTimeString("vi-VN");

// Kịch bản tự động: phần lớn thời gian ngồi đúng, thỉnh thoảng lệch (đủ lâu để rung) hoặc rời đệm
function nextScene() {
  const r = Math.random();
  if (r < 0.55) {
    scenePosture = "good";
    sceneUntil = Date.now() + rand(20, 40) * 1000;
  } else if (r < 0.93) {
    scenePosture = BAD_POSTURES[Math.floor(Math.random() * BAD_POSTURES.length)];
    // Có lần con tự chỉnh trước khi rung, có lần sau rung 1, có lần phải đến rung 2
    sceneUntil = Date.now() + rand(4, firstBuzzMs() * 2.6 / 1000) * 1000;
  } else {
    scenePosture = "empty";
    sceneUntil = Date.now() + rand(10, 20) * 1000;
  }
}

// ---------- 4. Ghi sự kiện ----------
async function endBad() {
  if (!bad) return;
  const b = bad;
  bad = null;
  if (!b.ref) return; // lệch quá ngắn, chưa ghi
  const now = Date.now();
  const durationSec = Math.round((now - b.since) / 1000);
  // Con tự chỉnh = đã chỉnh sau khi bị rung nhắc, trước khi đệm phải báo bố mẹ (lần rung thứ ALERT_AFTER)
  const selfCorrected = b.buzzCount >= 1 && b.buzzCount < ALERT_AFTER;
  await updateDoc(b.ref, {
    endedAt: Timestamp.fromMillis(now),
    durationSec,
    ongoing: false,
    selfCorrected,
    correctedAfterSec: b.firstBuzzAt ? Math.round((now - b.firstBuzzAt) / 1000) : null,
  });
  console.log(`   ↳ Hết lệch sau ${durationSec} giây${selfCorrected ? " · con tự chỉnh ✓" : ""}`);
}

async function trackPosture(posture, deviation) {
  const now = Date.now();
  if (!BAD_POSTURES.includes(posture)) return endBad();

  if (!bad || bad.posture !== posture) {
    await endBad();
    bad = { posture, since: now, ref: null, buzzCount: 0, firstBuzzAt: null, deviation };
  }
  bad.deviation = Math.max(bad.deviation, deviation);

  // Đủ lâu → ghi thành một lần ngồi lệch
  if (!bad.ref && now - bad.since >= BAD_MIN_SEC * 1000) {
    bad.ref = await addDoc(events(), {
      type: "bad_posture",
      posture,
      childId: state.childId,
      startedAt: Timestamp.fromMillis(bad.since),
      endedAt: null,
      durationSec: 0,
      ongoing: true,
      buzzCount: 0,
      selfCorrected: false,
      parentNotified: false,
      deviation: bad.deviation,
    });
  }
  if (!bad.ref) return;

  // Gói Basic (chốt 26/12): rung lần 1 sau firstBuzz, mỗi lần sau cách thêm một khoảng firstBuzz;
  // đến lần thứ ALERT_AFTER (3) thì báo phụ huynh. Tắt "Rung nhắc trên đệm" → không rung, chỉ ghi lần lệch.
  if (!state.settings.vibrate) return;
  const elapsed = now - bad.since;
  const next = bad.buzzCount + 1;
  if (next > ALERT_AFTER || elapsed < firstBuzzMs() * next) return;
  bad.buzzCount = next;
  const fields = { buzzCount: next, deviation: bad.deviation };
  if (next === 1) {
    bad.firstBuzzAt = now;
    fields.firstBuzzAt = Timestamp.fromMillis(now);
  }
  if (next === ALERT_AFTER) {
    // parentNotified: đệm yêu cầu báo phụ huynh. Cloud Function thấy cờ này sẽ gửi thông báo đẩy
    // rồi ghi notifiedAt → trang quản trị tính độ trễ = notifiedAt − buzz3At.
    fields.parentNotified = true;
    fields.buzz3At = Timestamp.fromMillis(now);
  }
  await updateDoc(bad.ref, fields);
  console.log(
    next === ALERT_AFTER
      ? `   ${"📳".repeat(next)} Rung lần ${next} + báo phụ huynh`
      : `   ${"📳".repeat(next)} Rung lần ${next} (${posture}, lệch ${bad.deviation} điểm)`
  );
}

async function trackSession(posture) {
  const now = Date.now();
  if (posture !== "empty" && !sessionStart) {
    sessionStart = now;
    breakSent = false;
    await addDoc(events(), { type: "session_start", childId: state.childId, startedAt: Timestamp.fromMillis(now) });
    console.log("   ▶ Bắt đầu phiên học");
  } else if (posture === "empty" && sessionStart) {
    await endSession();
  } else if (sessionStart && !breakSent && now - sessionStart >= breakAfterMs()) {
    breakSent = true;
    await addDoc(events(), {
      type: "break",
      childId: state.childId,
      startedAt: Timestamp.fromMillis(now),
      sittingMin: state.settings.breakAfterMin,
    });
    console.log("   ☕ Nhắc nghỉ giải lao");
  }
}

async function endSession() {
  if (!sessionStart) return;
  const start = sessionStart;
  sessionStart = null;
  const durationSec = Math.round((Date.now() - start) / 1000);
  await addDoc(events(), {
    type: "session_end",
    childId: state.childId,
    startedAt: Timestamp.fromMillis(start),
    endedAt: Timestamp.now(),
    durationSec,
  });
  console.log(`   ■ Kết thúc phiên học (${durationSec} giây)`);
}

// ---------- 5. Lệnh từ app / trang quản trị ----------
async function handleCommand(cmd) {
  const at = cmd?.at?.toMillis?.();
  if (!cmd || !at || at === state.lastCommandAt) return;
  state.lastCommandAt = at;
  if (cmd.type === "buzz") {
    console.log("   📳 Phụ huynh gửi lời nhắc → đệm rung");
  } else if (cmd.type === "recalibrate") {
    await updateDoc(padRef, { baseline: { ...lastPressure, at: serverTimestamp() }, calibratedAt: serverTimestamp() });
    console.log("   🎯 Hiệu chuẩn lại: đã lưu mốc tư thế mới");
  }
  await updateDoc(padRef, { command: null });
}

// ---------- 6. Vòng lặp gửi dữ liệu ----------
function nextTemperature(sitting) {
  const body = sitting ? 33 : 26;
  const target = { auto: temperature > 28 ? 27 : body, cool: 26, heat: 31, off: body }[state.tempMode] ?? body;
  temperature += (target - temperature) * 0.1 + rand(-0.1, 0.1);
  return Math.round(temperature * 10) / 10;
}

async function tick() {
  if (!manual && Date.now() >= sceneUntil) nextScene();
  const pressure = readSensors(scenePosture);
  lastPressure = pressure;
  const { posture, deviation } = classify(pressure);

  await updateDoc(padRef, {
    online: true,
    lastSeen: serverTimestamp(),
    wifi: "Mạnh",
    bluetooth: "Sẵn sàng",
    firmware: "sim-2.0",
    model: "SmartPad Pro",
    current: {
      posture,
      pressure,
      temperature: nextTemperature(posture !== "empty"),
      sittingSince: sessionStart ? Timestamp.fromMillis(sessionStart) : null,
      updatedAt: serverTimestamp(),
    },
  });
  await trackSession(posture);
  await trackPosture(posture, deviation);

  const p = pressure;
  console.log(
    `[${clock()}] ${posture.padEnd(12)} FL ${String(p.fl).padStart(3)} FR ${String(p.fr).padStart(3)} ` +
    `BL ${String(p.bl).padStart(3)} BR ${String(p.br).padStart(3)}  ${manual ? "(thủ công)" : "(tự động)"}`
  );
}

async function loop() {
  try {
    await tick();
  } catch (e) {
    console.error("Lỗi gửi dữ liệu:", e.code || e.message);
  }
  setTimeout(loop, INTERVAL_MS);
}

// ---------- 7. Khởi động: đệm phải có trên hệ thống và thuộc tài khoản này ----------
async function ensurePad() {
  padRef = doc(db, "pads", PAD_ID);
  const snap = await getDoc(padRef);
  if (!snap.exists()) {
    // Giống đệm mới xuất xưởng: chưa gắn với con nào, chờ phụ huynh ghép đôi trong app
    await setDoc(padRef, {
      ownerId: state.uid,
      childId: null,
      name: "SmartPad",
      model: "SmartPad Pro",
      firmware: "sim-2.0",
      features: ["posture", "sit_timer", "temperature", "vibration"],
      online: false,
      lastSeen: null,
      current: null,
      settings: { tempMode: "auto", integrations: { vika: true, voca: false } },
      createdAt: serverTimestamp(),
    });
    console.log(`Đã tạo đệm ${PAD_ID}. Mở app → Cài đặt → ghép đôi đệm, nhập mã ${PAD_ID}.`);
  } else {
    console.log(`Dùng đệm ${PAD_ID}.`);
  }

  // Lắng nghe đệm: con được gắn, mốc tư thế, chế độ nhiệt, lệnh từ app
  let unsubChild = null;
  onSnapshot(padRef, (s) => {
    const d = s.data() ?? {};
    state.baseline = d.baseline ?? null;
    state.tempMode = d.settings?.tempMode ?? "auto";
    handleCommand(d.command).catch((e) => console.error("Lỗi xử lý lệnh:", e.code || e.message));

    if (d.childId !== state.childId) {
      state.childId = d.childId ?? null;
      if (unsubChild) unsubChild();
      unsubChild = null;
      if (!state.childId) {
        console.log(`⚠ Đệm chưa gắn với hồ sơ con nào. Vào app → Cài đặt → ghép đôi, nhập mã ${PAD_ID}.`);
        return;
      }
      // Lắng nghe cài đặt nhắc nhở của con: app đổi là đệm đổi theo ngay
      unsubChild = onSnapshot(doc(db, "users", state.uid, "children", state.childId), (c) => {
        const r = c.data()?.settings?.reminder ?? {};
        state.settings = {
          sensitivity: r.sensitivity ?? 1,
          firstBuzzMin: r.firstBuzzMin ?? 2,
          breakAfterMin: r.breakAfterMin ?? 45,
          vibrate: r.vibrate ?? true,
        };
        console.log(
          `⚙ Cài đặt của ${c.data()?.name ?? "con"}: độ nhạy ${["Thấp", "Vừa", "Cao"][state.settings.sensitivity]}, ` +
          `rung sau ${state.settings.firstBuzzMin}′ (= ${firstBuzzMs() / 1000}s), nhắc nghỉ sau ${state.settings.breakAfterMin}′ (= ${breakAfterMs() / 1000}s)`
        );
      });
    }
  });
}

// ---------- 8. Thoát gọn gàng ----------
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log("\nĐang tắt đệm...");
  try {
    await endBad();
    await endSession();
    if (padRef) await updateDoc(padRef, { online: false, lastSeen: serverTimestamp() });
  } catch (e) {
    console.error("Lỗi khi tắt:", e.code || e.message);
  }
  process.exit(0);
}

function listenKeys() {
  process.on("SIGINT", shutdown);
  if (!process.stdin.isTTY) return;
  readline.emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.on("keypress", (_str, key) => {
    if (!key) return;
    if (key.name === "q" || (key.ctrl && key.name === "c")) return shutdown();
    if (key.name === "a") {
      manual = false;
      sceneUntil = 0;
      console.log("→ Chế độ tự động");
    } else if (KEY_TO_POSTURE[key.name]) {
      manual = true;
      scenePosture = KEY_TO_POSTURE[key.name];
      console.log(`→ Thủ công: ${scenePosture}`);
    }
  });
}

// ---------- Bắt đầu ----------
try {
  const cred = await signInWithEmailAndPassword(auth, env.SIM_EMAIL, env.SIM_PASSWORD);
  state.uid = cred.user.uid;
  console.log(`Đã đăng nhập: ${cred.user.email}`);
  await ensurePad();
} catch (e) {
  console.error("Không khởi động được:", e.code || e.message);
  if (e.code === "permission-denied") {
    console.error("→ Kiểm tra đã dán firestore.rules vào Firebase Console chưa, và đệm có thuộc tài khoản này không.");
  }
  process.exit(1);
}

console.log(`Gửi dữ liệu mỗi ${INTERVAL_MS / 1000} giây · 1 phút cài đặt = ${TIME_SCALE} giây thật.`);
console.log("Phím: g l r f b e = đổi tư thế, a = tự động, q = thoát\n");
// START_POSTURE (tùy chọn): bắt đầu ở một tư thế cố định, vd. lean_left — tiện khi thử / demo
if (env.START_POSTURE && PROFILES[env.START_POSTURE]) {
  manual = true;
  scenePosture = env.START_POSTURE;
  console.log(`→ Thủ công: ${scenePosture} (từ START_POSTURE)`);
}
listenKeys();
loop();
