// Câu "phân tích" tự động từ số liệu thật (hướng lệch nhiều nhất + giờ hay bị nhắc).
// Đây là quy tắc viết sẵn, KHÔNG phải AI thật — dùng ở màn Premium (bản trình diễn).
import { postureInfo } from "../posture";
import { periodStats, peakBadHour, startOfWeek } from "./stats";

export const TIPS = {
  lean_left: "Thử kê sách vở thẳng trước mặt con nhé.",
  lean_right: "Kiểm tra đèn bàn và vở có đặt lệch sang phải không.",
  lean_forward: "Thử nâng sách lên hoặc kéo ghế sát bàn hơn.",
  lean_back: "Ghế có thể quá sâu, thử kê thêm gối tựa lưng.",
};

const DIRECTIONS = ["lean_left", "lean_forward", "lean_right", "lean_back"];

// Tóm tắt tuần này của con: điểm tư thế (0–100), so với tuần trước, câu nhận xét và gợi ý
export function weekInsight(name, events, pad, online, now) {
  const s = periodStats(events, pad, online, "Tuần", now);
  const { total, prev } = s;
  const dirs = DIRECTIONS.map((code) => ({ code, n: total.directions[code] ?? 0 })).sort((a, b) => b.n - a.n);
  const topCode = dirs[0].n > 0 ? dirs[0].code : null;
  const hour = peakBadHour(events, startOfWeek(now), now + 1);

  // Điểm = 70% tỉ lệ ngồi đúng + 30% tỉ lệ con tự chỉnh (chưa có số liệu → null)
  const score = (t) => {
    if (!t || t.goodRatio == null) return null;
    const self = t.buzzed ? t.selfCorrected / t.buzzed : 1;
    return Math.round((t.goodRatio * 0.7 + self * 0.3) * 100);
  };
  const now7 = score(total);
  const old7 = score(prev);
  const self = total.buzzed ? total.selfCorrected / total.buzzed : null;

  let text;
  let tip;
  if (!topCode) {
    text = `${name} chưa bị rung nhắc lần nào trong tuần này. Dáng ngồi đang rất tốt!`;
    tip = "Gợi ý: giữ thói quen đứng dậy vận động sau mỗi 45 phút học.";
  } else {
    const label = postureInfo(topCode).label.toLowerCase();
    text = `${name} hay ${label}${hour != null ? ` vào khoảng ${hour}h` : ""}. Nếu kéo dài, con dễ mỏi vai và lưng.`;
    tip = topCode === "lean_forward" && hour != null
      ? `Gợi ý: cho con nghỉ 5 phút lúc ${hour - 1}h45, đặt sách thẳng trước mặt.`
      : `Gợi ý: ${TIPS[topCode].charAt(0).toLowerCase()}${TIPS[topCode].slice(1)}`;
  }

  return {
    score: now7,
    scoreDelta: now7 != null && old7 != null ? now7 - old7 : null,
    goodRatio: total.goodRatio,
    goodDelta: total.goodRatio != null && prev?.goodRatio != null ? Math.round((total.goodRatio - prev.goodRatio) * 100) : null,
    selfRate: self,
    studySec: total.studySec,
    text,
    tip,
  };
}

export function scoreLabel(score) {
  if (score == null) return "Chưa đủ dữ liệu";
  if (score >= 85) return "Rất tốt";
  if (score >= 70) return "Khá";
  if (score >= 50) return "Trung bình";
  return "Cần cải thiện";
}
