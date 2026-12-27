import { useEffect, useState } from "react";
import { collection, getDocs, onSnapshot } from "firebase/firestore";
import { db } from "./firebase.js";

// Đổi một snapshot Firestore thành mảng object { id, ref, ...dữ liệu }
function docsOf(snap) {
  return snap.docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data() }));
}

// Nghe một truy vấn theo thời gian thực (onSnapshot).
// makeQuery: hàm trả về query (hoặc null để không nghe gì). deps: khi nào cần tạo lại query.
export function useLiveQuery(makeQuery, deps) {
  const [state, setState] = useState({ data: [], loading: true, error: null });
  useEffect(() => {
    const q = makeQuery();
    if (!q) {
      setState({ data: [], loading: false, error: null });
      return undefined;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    // onSnapshot trả về hàm hủy nghe; React gọi nó khi rời trang hoặc deps đổi
    return onSnapshot(
      q,
      (snap) => setState({ data: docsOf(snap), loading: false, error: null }),
      (error) => {
        console.error(error); // lỗi thiếu index sẽ có link tạo index trong console
        setState({ data: [], loading: false, error });
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

// Nghe một document (vd. config/survey)
export function useLiveDoc(ref, key) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    return onSnapshot(
      ref,
      (snap) => setState({ data: snap.exists() ? snap.data() : null, loading: false, error: null }),
      (error) => setState({ data: null, loading: false, error })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

// Đồng hồ cập nhật mỗi vài giây, để chữ "10 giây trước" / Online tự đổi
export function useNow(intervalMs = 5000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

// Tải tất cả phụ huynh (users) + hồ sơ con của từng người + tất cả đệm (pads).
// Dùng chung cho trang Tổng quan, Tài khoản, Gia đình & đệm.
export function useFamilies() {
  const users = useLiveQuery(() => collection(db, "users"), []);
  const pads = useLiveQuery(() => collection(db, "pads"), []);
  const [children, setChildren] = useState({}); // { uid: [con...] }
  const [childrenLoading, setChildrenLoading] = useState(true);

  // Khóa đơn giản: danh sách uid. Chỉ tải lại hồ sơ con khi danh sách phụ huynh đổi.
  const uidKey = users.data.map((u) => u.id).join(",");

  useEffect(() => {
    if (users.loading) return;
    let cancelled = false;
    setChildrenLoading(true);
    // Mỗi phụ huynh có subcollection children riêng → đọc song song
    Promise.all(
      users.data.map(async (u) => {
        try {
          const snap = await getDocs(collection(db, "users", u.id, "children"));
          return [u.id, docsOf(snap)];
        } catch {
          return [u.id, []];
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      setChildren(Object.fromEntries(entries));
      setChildrenLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uidKey, users.loading]);

  const list = users.data.map((u) => ({
    ...u,
    children: children[u.id] || [],
    pads: pads.data.filter((p) => p.ownerId === u.id),
  }));

  return {
    users: list,
    pads: pads.data,
    loading: users.loading || pads.loading || childrenLoading,
    error: users.error || pads.error,
  };
}
