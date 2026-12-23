# SmartPad – Website (trang giới thiệu + trang quản trị)

Vite + React + Firebase (Auth + Firestore), dùng chung project Firebase `smartpad-f4138` với app điện thoại.

## Chạy thử

```bash
cd web
npm install
npm run dev        # mở http://localhost:5173
```

- Cần file `web/.env` (đã có sẵn; mẫu ở `.env.example`). Thiếu file này trang sẽ báo lỗi "Thiếu cấu hình Firebase".
- `npm run build` tạo bản hoàn chỉnh trong thư mục `dist/`.

## Các trang

| Đường dẫn | Trang |
|---|---|
| `/` | Trang giới thiệu, form "Tham gia dùng thử" ghi vào `signups` |
| `/admin/login` | Đăng nhập nhóm dự án |
| `/admin` | Tổng quan thử nghiệm |
| `/admin/accounts` | Tài khoản phụ huynh + nhóm dự án |
| `/admin/devices` | Gia đình & đệm |
| `/admin/events` | Nhật ký sự kiện (gán nhãn) |
| `/admin/signups` | Đăng ký dùng thử |
| `/admin/survey` | Khảo sát |
| `/admin/partners` | Đối tác & tích hợp |

## Tự cấp quyền quản trị cho mình

1. Tạo tài khoản (đăng ký trong app SmartPad, hoặc Firebase Console › Authentication › Add user).
2. Firebase Console › **Authentication** › tab Users: chép **User UID** của bạn.
3. Firebase Console › **Firestore Database** › tạo collection `admins`, document ID = UID vừa chép, thêm trường:
   - `role` (string) = `admin` (được sửa) hoặc `member` (chỉ xem)
   - tùy chọn: `name`, `email`
4. Vào `/admin/login` và đăng nhập.

## Cần tạo index cho sự kiện

Trang **Tổng quan** và **Nhật ký sự kiện** đọc sự kiện của mọi đệm cùng lúc (collection group `events`, sắp xếp theo `startedAt`).
Lần đầu mở, Firestore sẽ báo lỗi thiếu index: trang hiện link "Tạo index trong Firebase Console" (link cũng có trong Console của trình duyệt, F12).
Bấm link, xác nhận tạo index (phạm vi **Collection group**, trường `startedAt`), đợi vài phút rồi tải lại trang.

## Ghi chú

- Độ trễ thông báo chỉ tính được khi sự kiện `bad_posture` có cả `notifiedAt` và `buzz2At` (thời điểm rung lần 2).
- Ảnh trên trang giới thiệu đang là hình minh họa SVG (`src/components/Illustrations.jsx`); có ảnh thật thì thay vào.
- Các chỗ `[GIÁ ĐỆM]`, `[GIÁ/THÁNG]`, `[TÊN TRƯỜNG/CHƯƠNG TRÌNH]`, `[EMAIL NHÓM]` giữ nguyên như thiết kế, sửa trong `src/pages/Landing.jsx`.
