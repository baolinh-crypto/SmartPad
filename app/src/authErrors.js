export function authErrorMessage(code) {
  switch (code) {
    case "auth/invalid-email":
      return "Email không hợp lệ.";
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
    default:
      return "Có lỗi xảy ra, vui lòng thử lại.";
  }
}