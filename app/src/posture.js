// Mã tư thế (đệm gửi lên) → chữ hiển thị trong app
//   title: tiêu đề lớn trên thẻ trạng thái ở Trang chủ
//   short: dạng ngắn trong câu ("Rung lần 1 · lệch trái")
//   label: dạng viết hoa trong biểu đồ ("Lệch trái")
//   bad:   có phải tư thế sai không
export const POSTURE_INFO = {
  good: { title: "Đang ngồi đúng tư thế", short: "ngồi đúng", label: "Ngồi đúng", bad: false },
  lean_left: { title: "Đang ngồi lệch trái", short: "lệch trái", label: "Lệch trái", bad: true },
  lean_right: { title: "Đang ngồi lệch phải", short: "lệch phải", label: "Lệch phải", bad: true },
  lean_forward: { title: "Đang chồm về trước", short: "chồm trước", label: "Chồm trước", bad: true },
  lean_back: { title: "Đang ngả ra sau", short: "ngả sau", label: "Ngả sau", bad: true },
  empty: { title: "Con chưa ngồi vào đệm", short: "rời đệm", label: "Rời đệm", bad: false },
};

export function postureInfo(code) {
  return POSTURE_INFO[code] ?? POSTURE_INFO.empty;
}

// 95 giây → "1 phút 35 giây"
export function formatDuration(totalSec) {
  const s = Math.max(0, Math.round(totalSec));
  const min = Math.floor(s / 60);
  const sec = s % 60;
  if (min === 0) return `${sec} giây`;
  if (min < 60) return sec ? `${min} phút ${sec} giây` : `${min} phút`;
  return `${Math.floor(min / 60)} giờ ${min % 60} phút`;
}
