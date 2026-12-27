# Bộ giả lập đệm SmartPad

Giả lập 4 cảm biến áp lực, tính tư thế ngồi, rung nhắc 2 mức và gửi dữ liệu lên Firestore như một đệm thật.

## Chạy lần đầu

1. Mở `simulator/.env`, điền `SIM_EMAIL` và `SIM_PASSWORD`: tài khoản bạn đã đăng ký trong app.
2. Dán nội dung `../firestore.rules` vào Firebase Console → Firestore Database → Rules → **Publish**.
3. Trong PowerShell:
   ```powershell
   cd C:\Projects\smartpad\simulator
   npm install
   npm start
   ```
4. Nếu đệm chưa gắn với con nào: mở app → Cài đặt → ghép đôi đệm, nhập mã `SP-0001`.

## Đệm giả làm gì

| Việc | Ghi vào Firestore |
|---|---|
| Mỗi 3 giây gửi lực 4 góc, tư thế, nhiệt độ | `pads/SP-0001.current` |
| Con ngồi xuống / rời đệm | sự kiện `session_start` / `session_end` |
| Lệch ≥ 3 giây | sự kiện `bad_posture` (đang diễn ra) |
| Lệch quá "Chờ trước khi rung lần 1" | rung lần 1 (`buzzCount: 1`) |
| Lệch thêm một khoảng nữa | rung lần 2 (`buzzCount: 2`) |
| Lệch thêm một khoảng nữa | rung lần 3 + báo phụ huynh (`parentNotified: true`, `buzz3At`) |
| Bố mẹ tắt "Rung nhắc trên đệm" | không rung, chỉ ghi lại lần ngồi lệch |
| Chỉnh lại sau rung 1 | `selfCorrected: true` (được +1 sao) |
| Ngồi liên tục quá "Nhắc nghỉ sau" | sự kiện `break` |
| App bấm "Gửi lời nhắc" / web bấm "Hiệu chuẩn lại" | đọc `pads/SP-0001.command` |

Cài đặt trong app (độ nhạy, thời gian chờ, chế độ nhiệt) được đọc **realtime**: đổi trong app là đệm đổi theo ngay.

**Thời gian thu nhỏ:** 1 phút trong cài đặt = `TIME_SCALE` giây thật (mặc định 5). Vd. "chờ 2 phút rồi rung" → rung sau 10 giây.

## Phím điều khiển

| Phím | Tác dụng |
|---|---|
| `g` | Ngồi đúng |
| `l` / `r` | Lệch trái / phải |
| `f` / `b` | Chồm trước / ngả sau |
| `e` | Rời đệm |
| `a` | Quay lại chế độ tự động |
| `q` | Thoát (báo đệm offline) |

## Lưu ý

Mỗi 3 giây ghi 1 lần ≈ 1.200 lần ghi/giờ (+ sự kiện). Gói miễn phí của Firestore cho 20.000 lần ghi/ngày, vậy nên tắt simulator khi không dùng.
