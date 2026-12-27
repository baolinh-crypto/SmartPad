// Đổi mã lỗi Firebase Auth thành câu tiếng Việt dễ hiểu
export function authErrorMessage(code) {
  // In mã lỗi ra terminal của Expo để dễ tìm nguyên nhân
  console.log("Firebase Auth error:", code);

  switch (code) {
    case "auth/invalid-email":
      return "Email không hợp lệ.";
    case "auth/missing-email":
      return "Vui lòng nhập email.";
    case "auth/missing-password":
      return "Vui lòng nhập mật khẩu.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email hoặc mật khẩu không đúng.";
    case "auth/email-already-in-use":
      return "Email này đã được đăng ký.";
    case "auth/weak-password":
      return "Mật khẩu cần ít nhất 6 ký tự.";
    case "auth/too-many-requests":
      return "Bạn thử quá nhiều lần. Vui lòng đợi một lát.";
    case "auth/network-request-failed":
      return "Không có kết nối mạng.";
    case "auth/operation-not-allowed":
      return "Chưa bật đăng nhập Email/Mật khẩu trong Firebase Console.";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "Cấu hình Firebase sai (API key). Kiểm tra file .env.";
    default:
      return "Có lỗi xảy ra, vui lòng thử lại.";
  }
}
