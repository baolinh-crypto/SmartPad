import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase.js";

const AdminContext = createContext(null);

// Đọc admins/{uid}: có doc → là nhóm dự án; role "admin" được sửa, "member" chỉ xem
export async function loadAdmin(uid) {
  const snap = await getDoc(doc(db, "admins", uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export function AdminProvider({ children }) {
  const [state, setState] = useState({ user: null, admin: null, loading: true });

  useEffect(() => {
    // Firebase gọi hàm này mỗi khi đăng nhập / đăng xuất (kể cả lúc mở lại trang)
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ user: null, admin: null, loading: false });
        return;
      }
      setState((s) => ({ ...s, loading: true }));
      try {
        const admin = await loadAdmin(user.uid);
        setState({ user, admin, loading: false });
      } catch {
        setState({ user, admin: null, loading: false });
      }
    });
  }, []);

  const value = {
    ...state,
    isAdmin: state.admin?.role === "admin", // chỉ admin mới hiện nút sửa
    logout: () => signOut(auth),
  };
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  return useContext(AdminContext);
}
