import { Suspense } from "react";
import { NavLink, Navigate, Outlet } from "react-router-dom";
import { useAdmin } from "../auth.jsx";
import { Loading } from "./ui.jsx";

// Menu bên trái – đúng thứ tự và chữ trong thiết kế
const MENU = [
  { to: "/admin", label: "Tổng quan thử nghiệm", end: true },
  { to: "/admin/accounts", label: "Tài khoản" },
  { to: "/admin/devices", label: "Gia đình & đệm" },
  { to: "/admin/events", label: "Nhật ký sự kiện" },
  { to: "/admin/preorders", label: "Đặt trước" },
  { to: "/admin/trial", label: "Đăng ký dùng thử" },
  { to: "/admin/signups", label: "Đăng ký (form cũ)" },
  { to: "/admin/survey", label: "Khảo sát" },
  { to: "/admin/partners", label: "Đối tác & tích hợp" },
];

export default function AdminLayout() {
  const { user, admin, loading, isAdmin, logout } = useAdmin();

  if (loading) {
    return (
      <div className="admin-shell admin-center">
        <Loading text="Đang kiểm tra đăng nhập..." />
      </div>
    );
  }
  // Chưa đăng nhập hoặc không có doc admins/{uid} → về trang đăng nhập
  if (!user || !admin) return <Navigate to="/admin/login" replace />;

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <span className="sidebar-brand">
          Smart<span>Pad</span> Admin
        </span>
        <nav className="sidebar-nav">
          {MENU.map((m) => (
            // NavLink tự thêm class "active" khi đang ở đúng trang
            <NavLink key={m.to} to={m.to} end={m.end} className="sidebar-link">
              {m.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <span className="sidebar-who">
          Đăng nhập: {isAdmin ? "Quản trị viên" : "Thành viên nhóm (chỉ xem)"}
          <br />
          {admin.name || user.email}
        </span>
        <button type="button" className="sidebar-logout" onClick={logout}>
          Đăng xuất
        </button>
      </aside>
      <main className="admin-main">
        {/* Suspense riêng để khi chuyển trang chỉ phần nội dung hiện "Đang tải", sidebar giữ nguyên */}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
