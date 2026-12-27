import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Loading } from "./components/ui.jsx";
import Landing from "./pages/Landing.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
// Trang quản trị chỉ tải khi cần (lazy) để trang giới thiệu mở nhanh hơn
const AdminLayout = lazy(() => import("./components/AdminLayout.jsx"));
const Overview = lazy(() => import("./pages/admin/Overview.jsx"));
const Accounts = lazy(() => import("./pages/admin/Accounts.jsx"));
const Devices = lazy(() => import("./pages/admin/Devices.jsx"));
const Events = lazy(() => import("./pages/admin/Events.jsx"));
const Signups = lazy(() => import("./pages/admin/Signups.jsx"));
const Preorders = lazy(() => import("./pages/admin/Preorders.jsx"));
const TrialSignups = lazy(() => import("./pages/admin/TrialSignups.jsx"));
const Survey = lazy(() => import("./pages/admin/Survey.jsx"));
const Partners = lazy(() => import("./pages/admin/Partners.jsx"));

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        {/* Mọi trang /admin/... dùng chung khung sidebar; AdminLayout tự kiểm tra quyền */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="accounts" element={<Accounts />} />
          <Route path="devices" element={<Devices />} />
          <Route path="events" element={<Events />} />
          <Route path="preorders" element={<Preorders />} />
          <Route path="trial" element={<TrialSignups />} />
          <Route path="signups" element={<Signups />} />
          <Route path="survey" element={<Survey />} />
          <Route path="partners" element={<Partners />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
