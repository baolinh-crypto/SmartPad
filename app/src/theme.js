export const colors = {
  cream: "#FBF7F0",   // nền chính
  sand: "#F1E9DC",    // nền phụ
  paper: "#F4EFE6",   // ô nhỏ trong thẻ, huy hiệu đang khóa
  card: "#FFFDF9",    // nền thẻ
  border: "#E2D8C8",
  line: "#EFE7DA",    // đường kẻ giữa các dòng, nền thanh tiến độ
  inputBorder: "#CFC6B8", // viền ô nhập, công tắc đang tắt
  locked: "#EAE2D4",  // vòng tròn huy hiệu đang khóa
  ink: "#1F3A44",     // chữ đậm, nền tối
  body: "#4A555B",    // chữ thường
  muted: "#5E6A70",
  faint: "#6B757A",   // chữ ghi chú rất nhỏ
  rust: "#B5523B",    // màu nhấn (nút chính)
  rustDark: "#8E3B27", // chữ rust đậm (nhãn PREMIUM, link)
  rustDeep: "#6E2E1F", // chữ trên nền blush
  blush: "#F7E1D9",   // nền hồng nhạt (PREMIUM, huy hiệu)
  teal: "#1E8C82",
  tealDark: "#17695F", // chữ xanh trên nền sáng (chế độ, "con tự chỉnh")
  mintSoft: "#E4F1EF", // nền xanh rất nhạt (nhãn "Đang kết nối", hộp bảo mật)
  skySoft: "#E7EEF6",  // nền xanh dương nhạt
  navy: "#2F557E",     // biểu tượng xanh dương
  slate: "#5B7FA6",    // chấm "nhắc nghỉ" trong cảnh báo

  // Dùng trên thẻ tối (nền ink)
  inkSoft: "#2E5460",  // nút phụ, nhãn, mặt đệm
  inkText: "#C9DCD9",  // chữ phụ
  mint: "#C9F0E9",     // chữ nhãn "online"
  aqua: "#8FE0D4",     // điểm cảm biến cân bằng, nút chính chế độ tự quản
  peach: "#FFD9CC",    // tiêu đề trạng thái lệch
  rustSoft: "#E9A08C", // điểm lực mạnh trên sơ đồ đệm
  sage: "#8FB1AD",     // điểm lực yếu trên sơ đồ đệm, cột biểu đồ
  onRust: "#FFF8F3",   // chữ trên nút rust

  // Chế độ tự quản (giao diện tối cho 12–17 tuổi)
  teenBg: "#16303A",
  teenNav: "#1B3540",
  teenLine: "#24454F",
  teenMuted: "#9FBDB9",
  teenBorder: "#3E6470",
  teenStar: "#F3C9BC",
};

// Font Be Vietnam Pro: mỗi độ đậm là một tên font riêng (đã nạp trong App.js)
export const fonts = {
  regular: "BeVietnamPro_400Regular",
  medium: "BeVietnamPro_500Medium",
  semibold: "BeVietnamPro_600SemiBold",
  bold: "BeVietnamPro_700Bold",
};

// Viết tắt style chữ: text(22, "bold") thay cho { fontFamily, fontSize, color }
export function text(size, weight = "regular", color = colors.ink) {
  return { fontFamily: fonts[weight], fontSize: size, color };
}
