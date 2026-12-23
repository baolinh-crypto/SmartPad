// Các hàm nhỏ dùng chung: định dạng ngày giờ, số, nhãn tiếng Việt, xuất CSV

// Firestore Timestamp / Date / số → Date (hoặc null nếu không có)
export function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  if (ts instanceof Date) return ts;
  return new Date(ts);
}

const pad2 = (n) => String(n).padStart(2, "0");

// 20:41:07
export function formatTime(ts) {
  const d = toDate(ts);
  return d ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}` : "—";
}

// 17/12
export function formatDayMonth(ts) {
  const d = toDate(ts);
  return d ? `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}` : "—";
}

// 17/12/2026 20:41
export function formatDateTime(ts) {
  const d = toDate(ts);
  if (!d) return "—";
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// Ngày theo lịch: "Hôm nay", "Hôm qua", "3 ngày trước", "1 tuần trước"...
export function dayAgo(ts, now = Date.now()) {
  const d = toDate(ts);
  if (!d) return "—";
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(new Date(now)) - startOf(d)) / 86400000);
  if (days <= 0) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  if (days < 7) return `${days} ngày trước`;
  if (days < 30) return `${Math.floor(days / 7)} tuần trước`;
  return formatDayMonth(d) + "/" + d.getFullYear();
}

// Thời gian tương đối chính xác tới giây: "10 giây trước", "2 phút trước"...
export function timeAgo(ts, now = Date.now()) {
  const d = toDate(ts);
  if (!d) return "—";
  const sec = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (sec < 60) return `${sec} giây trước`;
  if (sec < 3600) return `${Math.floor(sec / 60)} phút trước`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} giờ trước`;
  return dayAgo(d, now);
}

// Đăng nhập gần nhất kiểu thiết kế: "Hôm nay, 20:41", "Hôm qua", "3 ngày trước"
export function lastLoginLabel(ts, now = Date.now()) {
  const d = toDate(ts);
  if (!d) return "Chưa đăng nhập";
  const label = dayAgo(d, now);
  return label === "Hôm nay" ? `Hôm nay, ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : label;
}

// 95 → "1 phút 35 giây"
export function formatDuration(totalSec) {
  if (totalSec == null || isNaN(totalSec)) return "—";
  const s = Math.round(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} giờ ${m} phút`;
  if (m > 0) return sec ? `${m} phút ${sec} giây` : `${m} phút`;
  return `${sec} giây`;
}

// Số kiểu Việt Nam: 0.5 → "0,5"
export function formatNumber(n, digits = 1) {
  if (n == null || isNaN(n)) return "—";
  return n.toLocaleString("vi-VN", { maximumFractionDigits: digits });
}

export function percent(part, total) {
  if (!total) return "—";
  return `${Math.round((part / total) * 100)}%`;
}

export function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// Đệm coi là online khi online = true VÀ lần gửi cuối trong vòng 20 giây
export function isPadOnline(pad, now = Date.now()) {
  const last = toDate(pad?.lastSeen);
  return !!pad?.online && !!last && now - last.getTime() <= 20000;
}

// Tuổi của con: dùng trường age, nếu không có thì tính từ birthYear (simulator tạo birthYear)
export function childAge(child) {
  if (child?.age != null && child.age !== "") return Number(child.age);
  if (child?.birthYear) return new Date().getFullYear() - Number(child.birthYear);
  return null;
}

// Mã gia đình: familyCode, nếu chưa có thì lấy 6 ký tự đầu của uid
export function familyCodeOf(user) {
  if (!user) return "—";
  return user.familyCode || user.id.slice(0, 6);
}

export const PLAN_LABELS = { basic: "Basic", premium_trial: "Premium (thử)" };
export const PLAN_TONES = { basic: "teal", premium_trial: "rust" };

export const USER_STATUS = {
  active: { label: "Hoạt động", tone: "teal" },
  locked: { label: "Đã khóa", tone: "grey" },
  pending: { label: "Chờ xác thực", tone: "blue" },
};

export const POSTURE_LABELS = {
  good: "Ngồi đúng",
  lean_left: "Nghiêng trái",
  lean_right: "Nghiêng phải",
  lean_forward: "Cúi về trước",
  lean_back: "Ngả ra sau",
  empty: "Rời đệm",
};

// Hướng lệch dùng trong cột "Lệch so với mốc"
export const POSTURE_SIDE = {
  lean_left: "Trái",
  lean_right: "Phải",
  lean_forward: "Trước",
  lean_back: "Sau",
};

export const EVENT_TYPES = {
  bad_posture: "Rung nhắc",
  break: "Nhắc nghỉ",
  session_start: "Bắt đầu phiên",
  session_end: "Kết thúc phiên",
  missed: "Bỏ sót (thêm tay)",
};

export const LABELS = {
  correct: { label: "Đúng", tone: "teal" },
  false_alarm: { label: "Báo nhầm", tone: "rust" },
  missed: { label: "Bỏ sót (thêm tay)", tone: "grey" },
};

// Ba mức giá trên form đăng ký (giống thiết kế)
export const PRICE_OPTIONS = ["990.000đ", "1.290.000đ", "1.590.000đ"];

// "1.290.000đ" → 1290000 (để so sánh mức giá)
export function priceValue(price) {
  const n = Number(String(price || "").replace(/[^\d]/g, ""));
  return isNaN(n) ? 0 : n;
}

// Tải bảng xuống thành file CSV (mở được bằng Excel, có dấu tiếng Việt)
export function downloadCsv(filename, headers, rows) {
  const escape = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers, ...rows].map((r) => r.map(escape).join(","));
  // "﻿" (BOM) giúp Excel nhận đúng mã UTF-8 nên không lỗi dấu
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Lấy mã đệm từ một sự kiện: đường dẫn là pads/{padId}/events/{id}
export function padIdOfEvent(ev) {
  return ev.ref?.parent?.parent?.id || "—";
}
