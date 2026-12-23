// Cài đặt mặc định cho một hồ sơ con mới (giống số trong thiết kế Schedule)
export const DEFAULT_SETTINGS = {
  schedule: { days: ["T2", "T3", "T4", "T5", "T6"], start: "19:30", end: "21:00", lateAlertMin: 10 },
  reminder: { sensitivity: 1, firstBuzzMin: 2, breakAfterMin: 40 }, // sensitivity: 0 Thấp, 1 Vừa, 2 Cao
  notify: { secondBuzz: true, weekly: true, quiet: false },
};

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
