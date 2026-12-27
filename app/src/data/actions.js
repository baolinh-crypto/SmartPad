// Mọi thao tác GHI dữ liệu lên Firestore của app nằm ở đây
import { doc, collection, addDoc, getDoc, setDoc, updateDoc, serverTimestamp, increment, arrayUnion } from "firebase/firestore";
import { db } from "../../firebase";
import { DEFAULT_SETTINGS, DEFAULT_FEATURES } from "./defaults";

// Sửa hồ sơ phụ huynh. Ví dụ: updateProfile(uid, { parentName: "mẹ Linh" })
export function updateProfile(uid, fields) {
  return setDoc(doc(db, "users", uid), fields, { merge: true });
}

// Sửa một phần hồ sơ con. Dùng "đường dẫn có dấu chấm" để chỉ sửa đúng 1 trường con,
// vd. updateChild(uid, id, { "settings.schedule.days": ["T2","T3"] }) không xóa các cài đặt khác.
export function updateChild(uid, childId, fields) {
  return updateDoc(doc(db, "users", uid, "children", childId), fields);
}

// Tạo hồ sơ con mới với cài đặt mặc định, đặt làm con đang xem. Trả về id của con.
export async function createChild(uid, { name, age, group }) {
  const ref = await addDoc(collection(db, "users", uid, "children"), {
    name,
    age,
    group,
    padId: null,
    settings: DEFAULT_SETTINGS,
    reward: { title: "Cuối tuần đi công viên", cost: 150 },
    createdAt: serverTimestamp(),
  });
  await updateProfile(uid, { activeChildId: ref.id });
  return ref.id;
}

// Sửa đệm (chế độ nhiệt, tích hợp, mốc tư thế...)
export function updatePad(padId, fields) {
  return updateDoc(doc(db, "pads", padId), fields);
}

// Phụ huynh bấm "Gửi lời nhắc": ghi lệnh vào đệm, đệm (hoặc bộ giả lập) đọc được sẽ rung
export function sendReminder(padId) {
  return updatePad(padId, { command: { type: "buzz", at: serverTimestamp() } });
}

// Ghép đôi: gắn đệm có mã padId với hồ sơ con.
// - Đệm chưa có trên hệ thống → tạo mới, thuộc về phụ huynh này.
// - Đệm đã thuộc phụ huynh này → gắn sang con này.
// - Đệm thuộc gia đình khác → báo lỗi.
export async function claimPad(uid, childId, childName, padId) {
  const padRef = doc(db, "pads", padId);
  const snap = await getDoc(padRef);
  if (snap.exists()) {
    if (snap.data().ownerId !== uid) throw new Error("Đệm này đang thuộc một gia đình khác.");
    await updateDoc(padRef, { childId });
  } else {
    await setDoc(padRef, {
      ownerId: uid,
      childId,
      name: `Đệm của ${childName}`,
      model: "SmartPad Pro",
      firmware: "—",
      features: DEFAULT_FEATURES,
      online: false,
      lastSeen: null,
      current: null,
      settings: { tempMode: "auto", integrations: { vika: true, voca: false } },
      createdAt: serverTimestamp(),
    });
  }
  await updateChild(uid, childId, { padId });
}

// ---------- Sao thưởng & vỏ đệm (bản 2) ----------

// Dùng một vỏ đệm đã mở: giao diện app đổi màu theo vỏ đang dùng
export function applySkin(uid, childId, skinId) {
  return updateChild(uid, childId, { "skins.active": skinId });
}

// Mở vỏ đệm mới bằng sao rồi dùng luôn. Màn hình kiểm tra đủ sao trước khi gọi.
export function buySkin(uid, childId, skin) {
  return updateChild(uid, childId, {
    "skins.owned": arrayUnion(skin.id),
    "skins.active": skin.id,
    starsSpent: increment(skin.price),
  });
}

// Con đổi sao lấy phần thưởng bố mẹ hứa: trừ sao, ghi lại lần đổi gần nhất
export function redeemReward(uid, childId, reward) {
  return updateChild(uid, childId, {
    starsSpent: increment(reward.cost),
    lastRedeem: { title: reward.title, cost: reward.cost, at: serverTimestamp() },
  });
}
