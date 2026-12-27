// Tính thống kê từ danh sách sự kiện (pads/{padId}/events) + trạng thái đệm.
// Toàn bộ là hàm "thuần": nhận số liệu, trả kết quả, không đọc/ghi Firestore → dễ kiểm tra.
//
// Quy tắc sao thưởng: +1 sao mỗi lần con tự chỉnh sau rung lần 1, +1 sao mỗi 30 phút học.
// Một "ngày học" được tính khi con ngồi học ít nhất 5 phút; "ngày ngồi đúng" khi tỉ lệ ngồi đúng ≥ 80%.

export const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_STUDY_SEC = 5 * 60;
const GOOD_RATIO = 0.8;
export const DAY_LABELS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"]; // theo Date.getDay()

const ms = (ts) => (ts?.toMillis ? ts.toMillis() : null);
const overlap = (a1, a2, b1, b2) => Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));

export function startOfDay(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
// Tuần bắt đầu từ thứ 2
export function startOfWeek(t) {
  const d = new Date(startOfDay(t));
  const back = (d.getDay() + 6) % 7; // T2 → 0, CN → 6
  return d.getTime() - back * DAY_MS;
}

// Phiên học đang diễn ra (con đang ngồi): lấy từ trạng thái đệm
function ongoingSession(pad, online) {
  const since = ms(pad?.current?.sittingSince);
  if (!online || !since || pad?.current?.posture === "empty") return null;
  return since;
}

// Thống kê trong khoảng thời gian [from, to)
export function intervalStats(events, pad, online, from, to, now) {
  const end = Math.min(to, now);
  let studySec = 0;
  let badSec = 0;
  let buzzes = 0;
  let buzzed = 0;
  let selfCorrected = 0;
  let parentNotified = 0;
  let breaks = 0;
  const directions = {};

  for (const e of events) {
    const start = ms(e.startedAt);
    if (start == null) continue;
    if (e.type === "session_end") {
      studySec += overlap(start, ms(e.endedAt) ?? start, from, end) / 1000;
    } else if (e.type === "bad_posture") {
      const stop = e.ongoing ? now : ms(e.endedAt) ?? start + (e.durationSec ?? 0) * 1000;
      badSec += overlap(start, stop, from, end) / 1000;
      if (start >= from && start < to) {
        buzzes += e.buzzCount ?? 0;
        if ((e.buzzCount ?? 0) >= 1) buzzed += 1;
        if (e.selfCorrected) selfCorrected += 1;
        if (e.parentNotified) parentNotified += 1;
        if ((e.buzzCount ?? 0) >= 1) directions[e.posture] = (directions[e.posture] ?? 0) + 1;
      }
    } else if (e.type === "break" && start >= from && start < to) {
      breaks += 1;
    }
  }

  // Cộng phần phiên học đang diễn ra (chưa có sự kiện session_end)
  const sitting = ongoingSession(pad, online);
  if (sitting) studySec += overlap(sitting, now, from, end) / 1000;

  studySec = Math.round(studySec);
  badSec = Math.round(Math.min(badSec, studySec || badSec));
  const goodRatio = studySec > 0 ? Math.max(0, 1 - badSec / studySec) : null;
  return {
    studySec, badSec, goodRatio, buzzes, buzzed, selfCorrected, parentNotified, breaks, directions,
    stars: selfCorrected + Math.floor(studySec / 1800),
  };
}

export function dayStats(events, pad, online, dayStart, now) {
  return intervalStats(events, pad, online, dayStart, dayStart + DAY_MS, now);
}

const isStudyDay = (s) => s.studySec >= MIN_STUDY_SEC;
const isGoodDay = (s) => isStudyDay(s) && s.goodRatio != null && s.goodRatio >= GOOD_RATIO;

// Số liệu cho màn Thống kê theo kỳ: "Ngày" (theo khung 3 giờ), "Tuần" (7 ngày), "Tháng" (4 tuần)
export function periodStats(events, pad, online, period, now) {
  const today = startOfDay(now);
  let bins;
  let from;
  let to;
  let prevFrom;
  let prevTo;
  let label;

  if (period === "Ngày") {
    from = today;
    to = today + DAY_MS;
    prevFrom = today - DAY_MS;
    prevTo = today;
    label = "hôm nay";
    bins = [6, 9, 12, 15, 18, 21].map((h) => ({
      label: `${h}h`,
      from: today + h * 3600000,
      to: today + (h + 3) * 3600000,
    }));
  } else if (period === "Tháng") {
    const week = startOfWeek(now);
    from = week - 3 * 7 * DAY_MS;
    to = week + 7 * DAY_MS;
    prevFrom = null;
    label = "4 tuần qua";
    bins = [3, 2, 1, 0].map((k) => ({
      label: k === 0 ? "Tuần này" : `${k} tuần trước`,
      from: week - k * 7 * DAY_MS,
      to: week - (k - 1) * 7 * DAY_MS,
    }));
  } else {
    const week = startOfWeek(now);
    from = week;
    to = week + 7 * DAY_MS;
    prevFrom = week - 7 * DAY_MS;
    prevTo = week;
    label = "tuần này";
    bins = [0, 1, 2, 3, 4, 5, 6].map((i) => ({
      label: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"][i],
      from: week + i * DAY_MS,
      to: week + (i + 1) * DAY_MS,
    }));
  }

  const total = intervalStats(events, pad, online, from, to, now);
  const prev = prevFrom != null ? intervalStats(events, pad, online, prevFrom, prevTo, now) : null;
  const barValues = bins.map((b) => intervalStats(events, pad, online, b.from, b.to, now).studySec);
  const current = bins.findIndex((b) => now >= b.from && now < b.to);
  return { label, total, prev, bins: bins.map((b, i) => ({ ...b, value: barValues[i] })), current };
}

// Sao thưởng, mục tiêu tuần, chuỗi ngày, huy hiệu
export function rewardStats(events, pad, online, settings, now) {
  const today = startOfDay(now);
  const days = []; // 30 ngày gần nhất, days[0] = hôm nay
  for (let i = 0; i < 30; i++) days.push(dayStats(events, pad, online, today - i * DAY_MS, now));

  const total = days.reduce((sum, d) => sum + d.stars, 0);

  // Chuỗi ngày ngồi đúng liên tiếp (hôm nay chưa đạt thì đếm từ hôm qua)
  let streak = 0;
  for (let i = isGoodDay(days[0]) ? 0 : 1; i < days.length && isGoodDay(days[i]); i++) streak++;
  let studyStreak = 0;
  for (let i = isStudyDay(days[0]) ? 0 : 1; i < days.length && isStudyDay(days[i]); i++) studyStreak++;

  // Mục tiêu tuần: các ngày từ thứ 2 đến CN
  const week = startOfWeek(now);
  const weekDays = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const start = week + i * DAY_MS;
    const s = dayStats(events, pad, online, start, now);
    let status = "todo";
    if (isGoodDay(s)) status = "done";
    else if (start === today) status = "today";
    else if (start < today) status = "missed";
    return { label: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"][i], status };
  });
  const goodDaysThisWeek = weekDays.filter((d) => d.status === "done").length;

  // Huy hiệu
  const last7 = events.filter((e) => ms(e.startedAt) >= today - 6 * DAY_MS);
  const breakOnTime = last7.some((b) => b.type === "break" && last7.some(
    (e) => e.type === "session_end" && ms(e.endedAt) >= ms(b.startedAt) && ms(e.endedAt) - ms(b.startedAt) <= 5 * 60000
  ));
  const quickFix = last7.some((e) => e.type === "bad_posture" && e.selfCorrected && (e.correctedAfterSec ?? 99) <= 15);
  // Tổng giờ học trong 30 ngày gần nhất (app chỉ tải dữ liệu 30 ngày)
  const studyHours = days.reduce((sum, d) => sum + (d.studySec ?? 0), 0) / 3600;

  // Chuỗi ngày ngồi đúng dài nhất trong 30 ngày
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = isGoodDay(d) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  // 8 huy hiệu (design/v2 V2Rewards). art = hình 3D deco-*, tone = màu ô (BADGE_TONES ở RewardsScreen)
  const badges = [
    { key: "straight3", label: "Ngồi thẳng 3 ngày", art: "deco-star", tone: "yellow", earned: streak >= 3 },
    { key: "quickFix", label: "Tự chỉnh nhanh", art: "deco-leaf", tone: "green", earned: quickFix },
    { key: "study10h", label: "Chăm học 10 giờ", art: "deco-heart", tone: "pink", earned: studyHours >= 10 },
    { key: "streak5", label: "Chuỗi 5 ngày", art: "deco-flame", tone: "orange", earned: streak >= 5 },
    { key: "breakOnTime", label: "Nghỉ đúng giờ", art: "deco-bubble", tone: "cyan", earned: breakOnTime },
    { key: "weekStar", label: "Siêu sao tuần", art: "deco-crown", tone: "purple", earned: goodDaysThisWeek >= 5 },
    { key: "streak30", label: "Chuỗi 30 ngày", art: "deco-sparkle", tone: "orange", earned: longest >= 30 },
    { key: "study100h", label: "Chăm học 100 giờ", art: "deco-gift", tone: "pink", earned: studyHours >= 100 },
  ];
  // Huy hiệu đã đạt xếp lên trước
  badges.sort((a, b) => Number(b.earned) - Number(a.earned));

  return { total, today: days[0].stars, streak, studyStreak, longest, weekDays, goodDaysThisWeek, badges };
}

// Con đã ngồi thẳng liền bao nhiêu phút (tính từ lúc ngồi xuống hoặc lần ngồi lệch gần nhất kết thúc).
// Dùng cho nhiệm vụ "ngồi thẳng 30 phút liền" ở Trang chủ. Không ngồi / đang lệch → 0.
export function goodStretchMin(events, pad, online, now) {
  const since = ongoingSession(pad, online);
  if (!since || pad?.current?.posture !== "good") return 0;
  let from = since;
  for (const e of events) {
    if (e.type !== "bad_posture") continue;
    if (e.ongoing) return 0;
    const end = ms(e.endedAt);
    if (end && end > from && end <= now) from = end;
  }
  return Math.floor((now - from) / 60000);
}

// Giờ trong ngày con hay bị rung nhắc nhất trong khoảng [from, to) — cho thẻ phân tích tuần
export function peakBadHour(events, from, to) {
  const count = {};
  for (const e of events) {
    const t = ms(e.startedAt);
    if (e.type !== "bad_posture" || !(e.buzzCount >= 1) || t < from || t >= to) continue;
    const h = new Date(t).getHours();
    count[h] = (count[h] ?? 0) + 1;
  }
  const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  return best ? Number(best[0]) : null;
}

// "19:30" → số phút trong ngày
export function parseTime(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + (m || 0);
}

// Con vào bàn đúng giờ: phiên bắt đầu trong khoảng [giờ học − 15 phút, giờ học + lateAlertMin]
export function startedOnTime(t, schedule) {
  const d = new Date(t);
  if (!schedule.days.includes(DAY_LABELS[d.getDay()])) return false;
  const minute = d.getHours() * 60 + d.getMinutes();
  const start = parseTime(schedule.start);
  return minute >= start - 15 && minute <= start + schedule.lateAlertMin;
}

// Giờ học tiếp theo theo lịch: { text, inSession }
export function nextSession(schedule, now) {
  const d = new Date(now);
  const minute = d.getHours() * 60 + d.getMinutes();
  const start = parseTime(schedule.start);
  const end = parseTime(schedule.end);
  if (!schedule.days.length) return { text: "Chưa đặt lịch học", inSession: false };
  const todayLabel = DAY_LABELS[d.getDay()];
  if (schedule.days.includes(todayLabel)) {
    if (minute >= start && minute < end) return { text: `Đang trong giờ học: ${schedule.start}–${schedule.end}`, inSession: true };
    if (minute < start) return { text: `Giờ học tiếp theo: ${schedule.start}`, inSession: false };
  }
  for (let i = 1; i <= 7; i++) {
    const label = DAY_LABELS[(d.getDay() + i) % 7];
    if (schedule.days.includes(label)) {
      const when = i === 1 ? "mai" : label;
      return { text: `Giờ học tiếp theo: ${schedule.start} ${when}`, inSession: false };
    }
  }
  return { text: "Chưa đặt lịch học", inSession: false };
}

// 5100 giây → "1 giờ 25′"
export function formatStudy(sec) {
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}′`;
  return `${Math.floor(min / 60)} giờ ${min % 60}′`;
}

// "2 phút trước"
export function timeAgo(t, now) {
  const sec = Math.max(0, Math.round((now - t) / 1000));
  if (sec < 60) return "vừa xong";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} phút trước`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.floor(h / 24)} ngày trước`;
}

export function formatClock(t) {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
