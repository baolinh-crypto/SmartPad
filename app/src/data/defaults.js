// Cài đặt mặc định cho một hồ sơ con mới (giống số trong thiết kế Schedule)
export const DEFAULT_SETTINGS = {
  // lateAlertOn: báo khi đến giờ học mà con chưa ngồi (sau lateAlertMin phút)
  schedule: { days: ["T2", "T3", "T4", "T5", "T6"], start: "19:30", end: "21:00", lateAlertMin: 10, lateAlertOn: true },
  // sensitivity: 0 Nhẹ nhàng, 1 Vừa, 2 Rất nhạy. vibrate: đệm có rung nhắc không.
  // Gói Basic (chốt 26/12): rung tối đa 3 lần, lần 3 thì báo bố mẹ (ALERT_AFTER_BUZZES); nhắc nghỉ sau 45 phút.
  reminder: { sensitivity: 1, firstBuzzMin: 2, breakAfterMin: 45, vibrate: true, aiAdapt: false },
  notify: { secondBuzz: true, weekly: true, quiet: false },
};

// Số lần rung nhắc trước khi báo bố mẹ (cố định ở gói Basic, đệm / bộ giả lập dùng cùng số này)
export const ALERT_AFTER_BUZZES = 3;

// Lấy cài đặt của con, chỗ nào chưa có thì dùng mặc định (hồ sơ cũ có thể thiếu trường)
export function childSettings(child) {
  const s = child?.settings ?? {};
  return {
    schedule: { ...DEFAULT_SETTINGS.schedule, ...s.schedule },
    reminder: { ...DEFAULT_SETTINGS.reminder, ...s.reminder },
    notify: { ...DEFAULT_SETTINGS.notify, ...s.notify },
  };
}

// Danh sách tính năng của đệm (đệm thật gửi lên, app dựa vào để hiện / ẩn phần tương ứng)
export const DEFAULT_FEATURES = ["posture", "sit_timer", "temperature", "vibration"];
