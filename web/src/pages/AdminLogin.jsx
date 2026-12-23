import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth } from "../firebase.js";
import { loadAdmin, useAdmin } from "../auth.jsx";
import { LogoMark } from "../components/ui.jsx";

// Đổi mã lỗi Firebase Auth thành câu tiếng Việt dễ hiểu
function authMessage(code) {
  switch (code) {
    case "auth/invalid-email":
      return "Email không hợp lệ.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email hoặc mật khẩu không đúng.";
    case "auth/user-disabled":
      return "Tài khoản này đã bị khóa. Liên hệ trưởng nhóm để mở lại.";
    case "auth/too-many-requests":
      return "Bạn thử sai quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.";
    case "auth/network-request-failed":
      return "Không có kết nối mạng.";
    default:
      return "Đăng nhập không thành công. Vui lòng thử lại.";
  }
}

const FEATURES = [
  { icon: "◉", title: "Theo dõi đệm thử nghiệm", text: "Trạng thái online, tư thế và sự kiện theo thời gian thực." },
  { icon: "✎", title: "Đăng ký & khảo sát", text: "Gom phản hồi phụ huynh và danh sách chờ dùng thử." },
  { icon: "⚿", title: "Phân quyền rõ ràng", text: "Admin được chỉnh sửa, thành viên chỉ xem số liệu." },
];

// Hình đệm 4 cảm biến; chấm giữa (trọng tâm) trôi nhẹ để minh họa đo tư thế
function PadArt() {
  return (
    <svg className="al-pad" viewBox="0 0 220 220" role="img" aria-label="Minh họa đệm SmartPad với bốn cảm biến lực">
      <rect x="10" y="10" width="200" height="200" rx="56" className="al-pad-body" />
      <rect x="34" y="34" width="152" height="152" rx="40" className="al-pad-inner" />
      <line x1="110" y1="44" x2="110" y2="176" className="al-pad-axis" />
      <line x1="44" y1="110" x2="176" y2="110" className="al-pad-axis" />
      {[
        [62, 62, 0],
        [158, 62, 0.6],
        [62, 158, 1.2],
        [158, 158, 1.8],
      ].map(([cx, cy, delay]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="18" className="al-pad-ring" style={{ animationDelay: `${delay}s` }} />
          <circle cx={cx} cy={cy} r="11" className="al-pad-sensor" />
        </g>
      ))}
      <circle cx="110" cy="110" r="9" className="al-pad-center" />
    </svg>
  );
}

export default function AdminLogin() {
  const { user, admin, loading } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  // Đã đăng nhập bằng tài khoản quản trị → vào thẳng trang tổng quan
  if (!loading && user && admin && !busy) return <Navigate to="/admin" replace />;

  // Đang đăng nhập bằng tài khoản thường (vd. tài khoản phụ huynh từ app)
  const wrongAccount = !loading && user && !admin && !busy;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!email.trim() || !password) {
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }
    setBusy(true);
    try {
      // "Ghi nhớ": giữ đăng nhập sau khi đóng trình duyệt; bỏ chọn thì chỉ trong phiên này
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      // Đăng nhập được chưa đủ: phải có doc admins/{uid} mới là nhóm dự án
      const adminDoc = await loadAdmin(cred.user.uid).catch(() => null);
      if (!adminDoc) {
        await signOut(auth);
        setError("Tài khoản này không có quyền quản trị. Nhờ admin thêm bạn vào danh sách nhóm dự án.");
        setBusy(false);
        return;
      }
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(authMessage(err.code));
      setBusy(false);
    }
  }

  async function handleForgot() {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Nhập email ở trên trước, rồi bấm “Quên mật khẩu?”.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo(`Nếu ${email.trim()} có tài khoản, thư đặt lại mật khẩu sẽ đến trong vài phút. Nhớ xem cả mục Spam.`);
    } catch (err) {
      setError(authMessage(err.code));
    }
  }

  function trackCaps(e) {
    setCapsLock(e.getModifierState?.("CapsLock") ?? false);
  }

  return (
    <div className="al-page">
      <aside className="al-side">
        <Link to="/" className="al-brand">
          <LogoMark size={40} />
          <span>
            Smart<em>Pad</em> <small>Console</small>
          </span>
        </Link>

        <div className="al-side-main">
          <PadArt />
          <h1>Mỗi lần con tự ngồi thẳng là một dữ liệu đáng giá.</h1>
          <ul className="al-features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <span className="al-feature-icon" aria-hidden="true">{f.icon}</span>
                <div>
                  <strong>{f.title}</strong>
                  <span>{f.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <span className="al-side-foot">Bản nội bộ · Nhóm dự án SmartPad</span>
      </aside>

      <main className="al-main">
        <div className="al-card">
          <span className="al-badge">Khu vực quản trị</span>
          <h2>Chào mừng trở lại</h2>
          <p className="al-sub">Đăng nhập bằng tài khoản nhóm dự án để vào bảng điều khiển.</p>

          {wrongAccount ? (
            <div className="al-wrong">
              <p>
                Bạn đang đăng nhập bằng <strong>{user.email}</strong>, nhưng tài khoản này chưa có quyền quản trị.
              </p>
              <button type="button" className="btn btn-dark btn-lg" onClick={() => signOut(auth)}>
                Đăng xuất & dùng tài khoản khác
              </button>
            </div>
          ) : (
            <form className="al-form" onSubmit={handleSubmit} noValidate>
              <label className="field">
                Email
                <input
                  type="email"
                  autoComplete="username"
                  placeholder="ten@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                />
              </label>

              <label className="field">
                <span className="al-label-row">
                  Mật khẩu
                  <button type="button" className="al-link" onClick={handleForgot}>
                    Quên mật khẩu?
                  </button>
                </span>
                <span className="al-password">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={trackCaps}
                    onKeyDown={trackCaps}
                  />
                  <button
                    type="button"
                    className="al-eye"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showPassword ? "Ẩn" : "Hiện"}
                  </button>
                </span>
                {capsLock && <span className="al-caps">⇪ Caps Lock đang bật</span>}
              </label>

              <label className="al-check">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Ghi nhớ đăng nhập trên máy này
              </label>

              {error && <div className="form-error" role="alert">{error}</div>}
              {info && <div className="form-success" role="status">{info}</div>}

              <button type="submit" className="btn btn-primary btn-lg al-submit" disabled={busy}>
                {busy && <span className="al-spinner" aria-hidden="true" />}
                {busy ? "Đang kiểm tra..." : "Đăng nhập"}
              </button>
            </form>
          )}

          <p className="al-note">
            Chưa có quyền? Nhờ admin thêm bạn trong Firebase (<code>admins/&#123;uid&#125;</code>).
            <br />
            <Link to="/">← Về trang giới thiệu</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
