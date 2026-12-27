// Bảng màu + font SmartPad BẢN 2 (kiểu game cho trẻ em) — design/v2/README.md
//
// Phần trên: màu chính thức của bản 2.
// Phần dưới: tên màu của bản 1, giữ lại để các màn chưa có thiết kế bản 2 (Ghép đôi, Hồ sơ, Đệm...)
// không bị lỗi, nhưng đã trỏ sang màu bản 2 → các màn đó tự đổi sang giao diện mới.
export const colors = {
  // ---- Bản 2 ----
  sky: "#E9F5FF",       // nền màn hình
  white: "#FFFFFF",     // thẻ
  ink: "#2A2350",       // chữ chính
  muted: "#5E5785",     // chữ phụ
  purple: "#6C4DFF",    // nút chính (chữ trắng)
  purpleDark: "#4A2FD0",
  purpleEdge: "#4528C9", // cạnh dưới nút tím
  yellow: "#FFC72C",    // sao, nút phụ (chữ ink)
  orange: "#FF8A1F",
  green: "#2DBE60",     // tốt, đã xong
  greenText: "#157A3B",
  greenSoft: "#DDF7E6",
  pink: "#FF5C8A",
  cyan: "#2EC4F0",
  coral: "#D92D43",     // ngồi lệch, cảnh báo
  coralSoft: "#FFE4E8",
  pill: "#F1ECFF",      // nền ô giá trị ("Vừa", "40 phút"), ngày chưa chọn
  dotLine: "#DCD3FA",   // đường chấm giữa các dòng
  inputBg: "#F7F4FF",
  inputBorder: "#E3DAFF",

  // ---- Tên cũ (bản 1) → màu bản 2 ----
  cream: "#F7F4FF",
  sand: "#F1ECFF",
  paper: "#F4EFFF",
  card: "#FFFFFF",
  border: "#E3DAFF",
  line: "#EDE7FF",
  locked: "#E6E1F3",
  body: "#4A4373",
  faint: "#7A74A0",
  rust: "#6C4DFF",      // nút chính cũ → tím
  rustDark: "#4A2FD0",
  rustDeep: "#3A2A8F",
  blush: "#FFE4EC",
  teal: "#2DBE60",      // xanh "tốt" cũ → xanh lá
  tealDark: "#157A3B",
  mintSoft: "#DDF7E6",
  skySoft: "#E3F3FF",
  navy: "#1689C4",
  slate: "#2EC4F0",
  // dùng trên thẻ tối
  inkSoft: "#4B3BA8",
  inkText: "#E6E0FF",
  mint: "#C9F7D9",
  aqua: "#7FE3A4",
  peach: "#FFD0DA",
  rustSoft: "#FF8FA3",
  sage: "#B9A8F5",
  onRust: "#FFFFFF",

  // Chế độ tự quản (giao diện tối cho 12–17 tuổi) — giữ nguyên
  teenBg: "#16303A",
  teenNav: "#1B3540",
  teenLine: "#24454F",
  teenMuted: "#9FBDB9",
  teenBorder: "#3E6470",
  teenStar: "#F3C9BC",
};

// Font bản 2: Nunito cho nội dung, Baloo 2 cho tiêu đề và con số (đã nạp trong App.js).
// Tên độ đậm cũ (regular/semibold/bold) vẫn dùng được, nay trỏ sang Nunito đậm hơn cho hợp kiểu game.
export const fonts = {
  regular: "Nunito_600SemiBold",
  medium: "Nunito_700Bold",
  semibold: "Nunito_800ExtraBold",
  bold: "Nunito_900Black",
  display: "Baloo2_800ExtraBold",
  displayMedium: "Baloo2_700Bold",
};

// Viết tắt style chữ: text(15, "bold") → Nunito; display(26) → Baloo 2 (tiêu đề, số lớn)
export function text(size, weight = "regular", color = colors.ink) {
  return { fontFamily: fonts[weight], fontSize: size, color };
}
export function display(size, color = colors.ink) {
  return { fontFamily: fonts.display, fontSize: size, color, lineHeight: Math.round(size * 1.15) };
}

// Bóng đổ kiểu 3D mềm (RN hỗ trợ CSS box-shadow từ bản 0.76, kiến trúc mới)
export const shadows = {
  card: "0px 8px 0px rgba(108,77,255,0.13), 0px 16px 30px rgba(84,52,170,0.16)",
  tile: "0px 6px 0px rgba(108,77,255,0.12), 0px 10px 18px rgba(84,52,170,0.12)",
  chip: "0px 4px 0px rgba(108,77,255,0.14), 0px 8px 14px rgba(84,52,170,0.12)",
  nav: "0px 8px 0px rgba(108,77,255,0.12), 0px 14px 28px rgba(84,52,170,0.2)",
};
