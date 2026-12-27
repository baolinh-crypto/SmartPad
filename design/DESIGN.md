# SmartPad – Bản thiết kế giao diện (dành cho agent code)

> **CÓ BẢN 2 (kiểu game cho trẻ em) trong thư mục `v2/`. Đọc `v2/README.md` trước. Màn nào có ở bản 2 thì làm theo bản 2; bảng màu và font bên dưới là của bản 1, đã được thay bằng bản 2.**

Thư mục này là **bản thiết kế gốc**. Khi làm màn nào, hãy mở cả 2 file của màn đó:

- `screens/<Tên>.png`: ảnh chụp, để thấy giao diện trông thế nào.
- `html/<Tên>.html`: mã HTML/CSS inline, để lấy **số đo chính xác** (màu, cỡ chữ, padding, bo góc, khoảng cách).

**Quy tắc:** làm giống thiết kế nhất có thể. Lấy giá trị từ style inline trong file HTML rồi chuyển sang StyleSheet của React Native (px → số, `display:flex` mặc định là cột trong RN, `gap` dùng được trên RN 0.71+). Icon SVG trong thiết kế thay bằng Ionicons tương đương (@expo/vector-icons). Số liệu trong thiết kế chỉ là minh họa, sau này sẽ lấy từ Firestore.

## Màn app (điện thoại, 390×844)

| File | Màn | Ghi chú |
|---|---|---|
| Login | Đăng nhập | |
| Main | Trang chủ | Thẻ trạng thái màu ink, 4 ô số liệu hôm nay, thẻ giờ học tiếp theo |
| Alerts | Cảnh báo | Thẻ thông báo đẩy, chip lọc, danh sách sự kiện theo ngày |
| Stats | Thống kê (Premium) | |
| Schedule | Lịch học & cài đặt | Dùng làm tab Cài đặt |
| Pair | Ghép đôi đệm | |
| Profile | Hồ sơ con & nhóm tuổi | |
| Rewards | Sao thưởng & huy hiệu | |
| Device | Đệm, nhiệt độ & kết nối | |
| Teen | Chế độ tự quản (12–17 tuổi) | |

Thanh tab dưới trong thiết kế có 4 tab: Trang chủ, Cảnh báo, Thống kê, Cài đặt. Màu tab đang chọn là rust #B5523B, chưa chọn là #5E6A70.

## Màn web (1280 rộng) – làm sau, bằng React + Vite trong thư mục web/

Landing (trang giới thiệu), Admin (tổng quan quản trị), Accounts, Devices, Events, Signups, Survey, Partners.

## Bảng màu (đã có trong app/src/theme.js)

cream #FBF7F0 (nền) · sand #F1E9DC · card #FFFDF9 · border #E2D8C8 · ink #1F3A44 (chữ chính, thẻ tối) · body #4A555B · muted #5E6A70 · rust #B5523B (nút chính, cảnh báo) · teal #1E8C82 (trạng thái tốt).

Font thiết kế: **Be Vietnam Pro** (400/500/600/700). Trong Expo cài bằng `npx expo install @expo-google-fonts/be-vietnam-pro expo-font`.
