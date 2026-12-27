// Kho dữ liệu chung của gia đình đang đăng nhập.
// Mở MỘT lần các kết nối realtime (onSnapshot) rồi chia sẻ cho mọi màn qua React Context,
// thay vì mỗi màn tự kết nối riêng (tốn lượt đọc Firestore và dễ lệch dữ liệu giữa các màn).
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  doc, collection, query, where, orderBy, onSnapshot, getDoc, setDoc, serverTimestamp, Timestamp,
} from "firebase/firestore";
import { auth, db } from "../../firebase";
import { useParentAlerts } from "./notifications";

export const FamilyContext = createContext(null);
const DAY_MS = 24 * 60 * 60 * 1000;
const HISTORY_DAYS = 30; // tải sự kiện 30 ngày gần nhất (đủ cho thống kê Tháng và sao thưởng)

export function FamilyProvider({ children: content }) {
  const uid = auth.currentUser.uid;
  const [profile, setProfile] = useState(undefined); // undefined = đang tải, null = chưa có
  const [kids, setKids] = useState(undefined);
  // Lưu kèm padId để biết dữ liệu thuộc đệm nào (đổi con → đổi đệm thì dữ liệu cũ tự bị bỏ qua)
  const [padState, setPadState] = useState({ padId: null, data: null });
  const [eventsState, setEventsState] = useState({ padId: null, list: [] });
  const [now, setNow] = useState(() => Date.now());

  // 1) Hồ sơ phụ huynh users/{uid}. Lần đầu đăng nhập thì tạo hồ sơ.
  useEffect(() => {
    const ref = doc(db, "users", uid);
    const email = auth.currentUser.email;
    (async () => {
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          // Hồ sơ mới: gói Basic, đang hoạt động. (Luật bảo mật chỉ cho đặt plan/status lúc TẠO,
          // sau đó chỉ admin đổi được.)
          await setDoc(ref, { email, plan: "basic", status: "active", createdAt: serverTimestamp(), lastLoginAt: serverTimestamp() });
        } else {
          // Hồ sơ đã có: chỉ cập nhật lần đăng nhập gần nhất (trang quản trị dùng)
          const extra = snap.data().createdAt ? {} : { createdAt: serverTimestamp() };
          await setDoc(ref, { email, lastLoginAt: serverTimestamp(), ...extra }, { merge: true });
        }
      } catch (e) {
        console.log("Lỗi ghi hồ sơ:", e.code);
      }
    })();
    return onSnapshot(ref, (snap) => setProfile(snap.exists() ? snap.data() : null), (e) => {
      console.log("Lỗi đọc hồ sơ:", e.code);
      setProfile(null);
    });
  }, [uid]);

  // 2) Danh sách con
  useEffect(() => {
    const q = query(collection(db, "users", uid, "children"), orderBy("createdAt", "asc"));
    return onSnapshot(q, (snap) => setKids(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => {
      console.log("Lỗi đọc hồ sơ con:", e.code);
      setKids([]);
    });
  }, [uid]);

  // Con đang xem: theo activeChildId, không có thì lấy con đầu tiên
  const child = useMemo(() => {
    if (!kids?.length) return null;
    return kids.find((k) => k.id === profile?.activeChildId) ?? kids[0];
  }, [kids, profile?.activeChildId]);
  const padId = child?.padId ?? null;

  // 3) Đệm của con đang xem (trạng thái realtime)
  useEffect(() => {
    if (!padId) return;
    return onSnapshot(
      doc(db, "pads", padId),
      (snap) => setPadState({ padId, data: snap.exists() ? { id: snap.id, ...snap.data() } : null }),
      (e) => {
        console.log("Lỗi đọc đệm:", e.code);
        setPadState({ padId, data: null });
      }
    );
  }, [padId]);

  // 4) Sự kiện của đệm trong 30 ngày gần nhất, mới nhất trước
  useEffect(() => {
    if (!padId) return;
    const since = new Date(Date.now() - HISTORY_DAYS * DAY_MS);
    since.setHours(0, 0, 0, 0);
    const q = query(
      collection(db, "pads", padId, "events"),
      where("startedAt", ">=", Timestamp.fromDate(since)),
      orderBy("startedAt", "desc")
    );
    return onSnapshot(q, (snap) => setEventsState({ padId, list: snap.docs.map((d) => ({ id: d.id, ...d.data() })) }), (e) => {
      console.log("Lỗi đọc sự kiện:", e.code);
      setEventsState({ padId, list: [] });
    });
  }, [padId]);

  // Chỉ dùng dữ liệu nếu đúng là của đệm đang xem
  const pad = padId && padState.padId === padId ? padState.data : null;
  const events = padId && eventsState.padId === padId ? eventsState.list : [];

  // Báo phụ huynh khi đệm đã nhắc 3 lần mà con chưa chỉnh (xem data/notifications.js)
  useParentAlerts(uid, child, events);

  // 5) Đồng hồ chung: 15 giây cập nhật một lần để tính "đã ngồi bao lâu", "còn online không"
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const value = {
    uid,
    profile: profile ?? null,
    kids: kids ?? [],
    child,
    pad,
    events,
    now,
    loading: profile === undefined || kids === undefined,
    online: isPadOnline(pad, now),
  };
  return <FamilyContext.Provider value={value}>{content}</FamilyContext.Provider>;
}

// Dùng trong màn hình: const { child, pad, events } = useFamily();
export function useFamily() {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error("useFamily phải dùng bên trong FamilyProvider");
  return ctx;
}

// Giống useFamily nhưng trả về null khi ở ngoài FamilyProvider (vd. màn Đăng nhập dùng chung khung nền)
export function useOptionalFamily() {
  return useContext(FamilyContext);
}

// Đệm được coi là online nếu tự báo online và gửi dữ liệu trong vòng 20 giây
export function isPadOnline(pad, now = Date.now()) {
  const last = pad?.lastSeen?.toMillis?.();
  return Boolean(pad?.online && last && now - last < 20000);
}
