# Cloud Functions của SmartPad

| Hàm | Khi nào chạy | Làm gì |
|---|---|---|
| `alertParent` | Một sự kiện `bad_posture` đổi `parentNotified` sang `true` (đệm rung lần 2) | Gửi thông báo đẩy tới phụ huynh, ghi `notifiedAt` |
| `weeklyReport` | 20:00 Chủ nhật (giờ VN) | Gửi tóm tắt tuần: giờ học, % ngồi đúng, số lần tự sửa |

Cả hai hàm tôn trọng cài đặt của con (`settings.notify.secondBuzz`, `weekly`, `quiet` 21:30–6:30).

## Cần chuẩn bị

1. **Gói Blaze** (trả theo dùng) cho project Firebase. Cloud Functions không chạy trên gói Spark miễn phí. Lượng dùng nhỏ thường vẫn nằm trong hạn mức miễn phí của Blaze.
2. Cài Firebase CLI và đăng nhập:
   ```powershell
   npm install -g firebase-tools
   firebase login
   ```
3. Cài thư viện và triển khai (chạy từ thư mục gốc `smartpad`):
   ```powershell
   cd functions; npm install; cd ..
   firebase deploy --only functions --project smartpad-f4138
   ```
4. **Push token**: Expo Go trên Android không nhận được thông báo đẩy từ xa. Cần:
   - `cd app; npx eas-cli@latest init` để có `projectId`;
   - tạo development build (`npx eas-cli@latest build --profile development`).
   Bản build đó tự lưu token vào `users/{uid}.pushTokens`, và hàm `alertParent` sẽ dùng token này.

Khi chưa có push token, app vẫn tự hiện thông báo cục bộ (nếu đang mở hoặc chạy nền).

Xem log: `firebase functions:log`.
