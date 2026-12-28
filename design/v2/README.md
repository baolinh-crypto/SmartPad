# SmartPad bản 2: giao diện kiểu game cho trẻ em (phong cách 3D dễ thương)

**Bản này thay thế bản 1 cho các màn sau.** Khi bản 1 và bản 2 cùng có một màn, làm theo bản 2.

| File (screens/*.png + html/*.html) | Màn |
|---|---|
| V2Login | Đăng nhập |
| V2Home | Trang chủ |
| V2Alerts | Cảnh báo |
| V2Rewards | Huy hiệu (kho sao, chuỗi ngày, bộ sưu tập 8 huy hiệu). Tab thứ 3 tên "Huy hiệu" |
| V2Skins | Bộ sưu tập vỏ đệm (màn mới) |
| V2Stats | Thống kê (có thẻ AI phân tích tuần) |
| V2Settings | Cài đặt (nhắc nhở Basic, thẻ Thời khóa biểu khóa Premium) |
| V2PremiumIntro | Premium: giới thiệu và nút Nâng cấp ngay |
| V2PremiumKids | Premium: nhập số bé, tên, tuổi |
| V2PremiumAnalyzing | Premium: AI đang phân tích |
| V2PremiumHome | Premium: tổng quan, điểm sức khỏe tư thế, AI phân tích, các ô báo cáo, hỏi AI |
| V2Landing | Web: trang đặt trước (pre-order), thứ tự: nỗi đau khách hàng → sản phẩm (Basic/Premium) → 6 tính năng → hình ảnh 5 vỏ đệm, cấu tạo, phụ kiện → pre-order (ưu đãi + form) → call to action → footer |

Các màn chưa có ở bản 2 (Ghép đôi đệm, Hồ sơ…) thì lấy bố cục từ bản 1 nhưng **dùng màu, font và kiểu nút của bản 2**.

## Mascot và skin
Thư mục `assets/` chứa 5 nhân vật gốc của SmartPad (`mascot-*.svg`), 5 đệm khoác skin (`cushion-*.svg`) và 10 hình trang trí 3D (`deco-*.svg`: star, coin, flame, heart, gift, flower, leaf, cloud, bubble, sparkle). Tất cả vẽ kiểu 3D bóng bẩy bằng gradient.

Trang web dùng thêm `skin-*.svg`: 6 vỏ đệm chần bông in mascot (ca-nhom, gau-mat, khung-long-dau, meo-sao-bang, tho-may, robo-bip), nhìn từ trên xuống. Trên web chúng được nghiêng 3D bằng CSS `transform: perspective(900px) rotateX(40deg) rotateZ(-6deg)`. Ảnh `photo-boy.jpg` là ảnh bé ngồi đệm ở phần đầu trang web.
gau-mat (Gấu Mật), khung-long-dau (Khủng Long Đậu), meo-sao-bang (Mèo Sao Băng), tho-may (Thỏ Mây), robo-bip (Robo Bíp).
Trong React Native: cài `npx expo install react-native-svg` và dùng `react-native-svg-transformer`, hoặc đổi SVG sang PNG rồi dùng `<Image>`.

## Bảng màu bản 2 (thay app/src/theme.js)
```js
export const colors = {
  sky: "#E9F5FF",      // nền màn hình
  white: "#FFFFFF",    // thẻ
  ink: "#2A2350",      // chữ chính
  muted: "#5E5785",    // chữ phụ
  purple: "#6C4DFF",   // nút chính (chữ trắng)
  purpleDark: "#4A2FD0",
  yellow: "#FFC72C",   // sao, nút phụ (chữ ink)
  orange: "#FF8A1F",
  green: "#2DBE60",    // tốt, đã xong
  greenText: "#157A3B",
  pink: "#FF5C8A",
  cyan: "#2EC4F0",
  coral: "#D92D43",    // ngồi lệch, cảnh báo
};
```
## Kiểu chung (3D mềm, không viền đen)
- Nền màn hình: gradient dọc hồng #FFE1F0 → tím nhạt #EEE5FF → xanh nhạt #DCF1FF (RN: `expo-linear-gradient`), rải vài hình `deco-*` mờ phía sau nội dung.
- Thẻ: nền trắng, viền 2px trắng, bo góc 28, bóng tím nhạt (rgba(108,77,255,.13) lệch 8px + bóng mờ 16px).
- Nút "kẹo": gradient dọc (tím #A48FFF → #6C4DFF → #5937EC; vàng #FFE68A → #FFC72C → #F7B200; hồng #FFA3C2 → #FF5C8A), dải sáng trắng ở mép trên, cạnh dưới đậm 6px (#4528C9 cho nút tím). Cao 48–52, bo 20, chữ Baloo 2 đậm 17–18px.
- Ô số liệu: gradient pastel chéo, có hình deco 3D ở góc trên phải.
- Thanh tab: nổi, bo 26, cách mép 12px; tab đang chọn là viên kẹo tím chữ trắng.
- Chấm trạng thái, ô ngày trong chuỗi: hình cầu gradient (radial) có điểm sáng.
- Font: **Baloo 2** cho tiêu đề và số, **Nunito** cho nội dung: `npx expo install @expo-google-fonts/baloo-2 @expo-google-fonts/nunito expo-font`.
- Không dùng emoji làm icon, dùng Ionicons.


## Vỏ đệm (ảnh thật)
`assets/pad-*.png` là 5 vỏ đệm đã tách nền: vu-tru (Khám phá vũ trụ), tho (Thỏ ngọt ngào), khung-long (Khủng long dũng cảm), ky-lan (Kỳ lân mơ mộng), the-thao (Thể thao năng động). Dùng ở màn Bộ sưu tập vỏ đệm và trang web. Các file `skin-*.svg`, `cushion-*.svg` cũ không còn dùng.

## Màu mè hơn
- Nền có chấm bi hồng và vàng rải đều (CSS: hai lớp `radial-gradient` lặp 38px) trên nền chuyển hồng → tím → xanh.
- Tiêu đề màn là chữ chuyển màu hồng #E8346F → tím #6C3BFF → xanh #1689C4.
- Icon thanh tab mỗi cái một màu: Trang chủ hồng, Cảnh báo cam, Phần thưởng vàng, Thống kê xanh dương, Cài đặt xanh lá.
- Web: mỗi mục một dải màu riêng (xanh dương, hồng-vàng, xanh lá), thẻ vỏ đệm nền màu đậm theo mẫu, chữ trắng.


## Phân gói (chốt 26/12)

### Giá chính thức và Early Bird (chốt 27/12)
| Sản phẩm | Giá |
|---|---|
| Đệm SmartPad (đã gồm app Basic) | **899.000đ/chiếc**, dự kiến ra mắt **tháng 8/2027** |
| Premium | **30.000đ/tháng** |
| Vỏ đệm (5 mẫu) | **89.000đ/vỏ** |

Phụ kiện bán kèm: vỏ đệm thay thế (89.000đ) và bộ pin kèm mạch sạc (149.000đ). Không bán dây đai.

**Early Bird – đăng ký trước tháng 8/2027.** Chỉ có **2 gói**, khách chọn 1:

| Gói | Quyền lợi | Giá còn |
|---|---|---|
| Gói 1 · Đăng ký nhận ưu đãi miễn phí | Giảm 5% | 855.000đ |
| Gói 2 · Đặt cọc 100.000đ (**Ưu đãi nhất**, chọn sẵn) | Giảm 12% + 3 tháng Premium (trị giá 90.000đ) + 1 vỏ đệm ngẫu nhiên | 792.000đ (cọc 100.000đ trừ vào giá, khi nhận hàng trả thêm 692.000đ) |

- **Đăng ký dùng thử miễn phí** là chương trình riêng, không phải gói thứ 3: chọn ngẫu nhiên 30 gia đình có con 5–17 tuổi, dùng thử đầy đủ Premium, không bắt buộc mua; không phụ thuộc việc đặt cọc.
- Form trên web có 4 ô bắt buộc giống trang 1 của form Google: Họ và tên, Số điện thoại, Email, "Bạn có con trong độ tuổi 5–17 không?" (Có/Không). Bấm nút thì mở form Google chính thức ở tab mới. Mục đặt trước trên web có id `#thu`.

### Tính năng theo gói
- **Basic** = mọi tính năng cài cố định, không cần AI: rung nhắc khi ngồi lệch; báo phụ huynh sau **3 lần nhắc**; thời gian học mỗi ngày; nhắc nghỉ sau **45 phút** học liên tục.
- **Premium** = giao diện riêng, mở bằng **nút vương miện** (Trang chủ góc trên phải, thẻ vàng ở Thống kê và Cài đặt): phân tích sức khỏe tư thế bằng AI dựa trên thói quen ngồi (không dùng học lực), thời khóa biểu, quản lý nhiều bé.
- Premium hiện **chỉ trưng bày**: chưa thu phí, chưa train AI; dữ liệu trên màn Premium là dữ liệu mẫu. Luồng: Intro → Kids → Analyzing → PremiumHome.
- **Đã bỏ:** làm ấm và massage.
