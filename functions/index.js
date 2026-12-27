// Cloud Functions cho SmartPad: chạy trên máy chủ Firebase, không cần app đang mở.
//
// 1) alertParent: khi đệm ghi parentNotified = true (rung lần 3 mà con vẫn ngồi sai — gói Basic)
//    -> gửi thông báo đẩy tới điện thoại phụ huynh qua Expo Push Service, rồi ghi notifiedAt.
// 2) weeklyReport: 20:00 Chủ nhật hằng tuần gửi tóm tắt tuần (nếu phụ huynh bật "Báo cáo tuần").
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger, setGlobalOptions } from "firebase-functions/v2";

initializeApp();
const db = getFirestore();
setGlobalOptions({ region: "asia-southeast1" }); // cùng vùng với Firestore

const POSTURE_SHORT = {
  lean_left: "lệch trái",
  lean_right: "lệch phải",
  lean_forward: "chồm trước",
  lean_back: "ngả sau",
};

// Giờ yên lặng 21:30–6:30 theo giờ Việt Nam (UTC+7)
function inQuietHours(date) {
  const vn = new Date(date.getTime() + 7 * 3600 * 1000);
  const minute = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  return minute >= 21 * 60 + 30 || minute < 6 * 60 + 30;
}

// Gửi tới Expo Push Service; xóa các token đã hỏng (app bị gỡ...)
async function sendPush(uid, tokens, title, body, data) {
  if (!tokens?.length) return false;
  const messages = tokens.map((to) => ({ to, title, body, data, sound: "default", channelId: "alerts" }));
  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(messages),
  });
  const json = await res.json();
  const results = json.data ?? [];
  const dead = tokens.filter((t, i) => results[i]?.details?.error === "DeviceNotRegistered");
  if (dead.length) await db.doc(`users/${uid}`).update({ pushTokens: FieldValue.arrayRemove(...dead) });
  const ok = results.some((r) => r.status === "ok");
  if (!ok) logger.warn("Expo push lỗi", json);
  return ok;
}

export const alertParent = onDocumentUpdated("pads/{padId}/events/{eventId}", async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  // Chỉ chạy đúng lúc parentNotified chuyển false -> true
  if (after.type !== "bad_posture" || before.parentNotified || !after.parentNotified || after.notifiedAt) return;

  const pad = (await db.doc(`pads/${event.params.padId}`).get()).data();
  if (!pad?.ownerId) return;
  const [userSnap, childSnap] = await Promise.all([
    db.doc(`users/${pad.ownerId}`).get(),
    after.childId ? db.doc(`users/${pad.ownerId}/children/${after.childId}`).get() : null,
  ]);
  const child = childSnap?.data();
  const notify = child?.settings?.notify ?? {};
  if (notify.secondBuzz === false) return;
  if (notify.quiet !== false && inQuietHours(new Date())) return;

  const name = child?.name ?? "Con";
  const sent = await sendPush(
    pad.ownerId,
    userSnap.data()?.pushTokens,
    `${name} vẫn ngồi ${POSTURE_SHORT[after.posture] ?? "sai tư thế"} sau ${after.buzzCount ?? 3} lần nhắc`,
    `Đệm đã rung nhắc ${after.buzzCount ?? 3} lần mà con chưa chỉnh. Bố mẹ nhắc con ngồi lại hoặc nghỉ một chút nhé.`,
    { padId: event.params.padId, eventId: event.params.eventId },
  );
  if (sent) await event.data.after.ref.update({ notifiedAt: FieldValue.serverTimestamp() });
});

export const weeklyReport = onSchedule({ schedule: "0 20 * * 0", timeZone: "Asia/Ho_Chi_Minh" }, async () => {
  const since = Timestamp.fromMillis(Date.now() - 7 * 24 * 3600 * 1000);
  const pads = await db.collection("pads").where("ownerId", "!=", null).get();
  for (const padDoc of pads.docs) {
    const pad = padDoc.data();
    if (!pad.childId) continue;
    const [userSnap, childSnap, events] = await Promise.all([
      db.doc(`users/${pad.ownerId}`).get(),
      db.doc(`users/${pad.ownerId}/children/${pad.childId}`).get(),
      padDoc.ref.collection("events").where("startedAt", ">=", since).get(),
    ]);
    const child = childSnap.data();
    if (!child || child.settings?.notify?.weekly === false) continue;

    let studySec = 0, badSec = 0, selfFix = 0;
    for (const d of events.docs) {
      const e = d.data();
      if (e.type === "session_end") studySec += e.durationSec ?? 0;
      if (e.type === "bad_posture") {
        badSec += e.durationSec ?? 0;
        if (e.selfCorrected) selfFix += 1;
      }
    }
    if (studySec < 60) continue;
    const ratio = Math.max(0, Math.round((1 - badSec / studySec) * 100));
    const hours = (studySec / 3600).toFixed(1);
    await sendPush(
      pad.ownerId,
      userSnap.data()?.pushTokens,
      `Tuần này của ${child.name}`,
      `Học ${hours} giờ, ngồi đúng ${ratio}% thời gian, tự sửa tư thế ${selfFix} lần.`,
      { type: "weekly" },
    );
  }
});
