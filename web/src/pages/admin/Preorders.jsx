import { collection, orderBy, query, updateDoc } from "firebase/firestore";
import { useState } from "react";
import { db } from "../../firebase.js";
import { useLiveQuery } from "../../hooks.js";
import { Badge, Empty, ErrorBox, FilterSelect, Loading, Metric, PageHeader } from "../../components/ui.jsx";
import { downloadCsv, formatDateTime } from "../../utils.js";

// 2 gói Early Bird (khớp với trang giới thiệu)
const PACKAGES = {
  free: { label: "Gói 1 · Miễn phí (−5%)", short: "Gói 1", price: "855.000đ", tone: "blue" },
  deposit100k: { label: "Gói 2 · Cọc 100.000đ (−12%)", short: "Gói 2", price: "792.000đ", tone: "rust" },
};
// Trạng thái xử lý: dùng chung với trang Đăng ký dùng thử (luật Firestore chỉ nhận đúng 4 giá trị này)
export const STATUSES = {
  new: { label: "Mới", tone: "blue" },
  called: { label: "Đã gọi", tone: "yellow" },
  closed: { label: "Đã chốt", tone: "teal" },
  cancelled: { label: "Hủy", tone: "grey" },
};
const PACKAGE_FILTER = [
  { value: "all", label: "Tất cả" },
  { value: "free", label: "Gói 1" },
  { value: "deposit100k", label: "Gói 2" },
];

export default function Preorders() {
  // Đơn mới nhất lên đầu
  const preorders = useLiveQuery(() => query(collection(db, "preorders"), orderBy("createdAt", "desc")), []);
  const [pkg, setPkg] = useState("all");
  const [message, setMessage] = useState("");
  const all = preorders.data;
  const list = pkg === "all" ? all : all.filter((p) => p.package === pkg);

  const count = (fn) => (preorders.loading ? "…" : all.filter(fn).length);

  async function changeStatus(p, status) {
    setMessage("");
    try {
      await updateDoc(p.ref, { status });
    } catch (err) {
      setMessage("Không đổi được trạng thái: " + err.message);
    }
  }

  function exportCsv() {
    downloadCsv(
      `smartpad-dat-truoc-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Thời gian", "Họ và tên", "Số điện thoại", "Email", "Có con 5–17", "Gói", "Giá còn", "Trạng thái"],
      list.map((p) => [
        formatDateTime(p.createdAt),
        p.name,
        p.phone,
        p.email,
        p.hasChild5to17 ? "Có" : "Không",
        PACKAGES[p.package]?.label || p.package,
        PACKAGES[p.package]?.price || "",
        STATUSES[p.status]?.label || p.status,
      ]),
    );
  }

  return (
    <>
      <PageHeader title="Đặt trước" subtitle="Ưu đãi Early Bird từ trang giới thiệu">
        <FilterSelect label="Gói" value={pkg} onChange={setPkg} options={PACKAGE_FILTER} />
        <button type="button" className="btn btn-primary" onClick={exportCsv} disabled={!list.length}>
          Xuất CSV
        </button>
      </PageHeader>

      <div className="metric-grid metric-grid-sm">
        <Metric small label="Tổng đặt trước" value={count(() => true)} />
        <Metric small label="Gói 1 · Miễn phí" value={count((p) => p.package === "free")} />
        <Metric small label="Gói 2 · Cọc 100.000đ" value={count((p) => p.package === "deposit100k")} />
        <Metric small dark label="Đã chốt" value={count((p) => p.status === "closed")} />
      </div>

      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={preorders.error} />

      <div className="card card-table">
        {preorders.loading ? (
          <Loading />
        ) : !list.length ? (
          <Empty>{all.length ? "Không có đơn nào thuộc gói này." : "Chưa có đơn đặt trước nào. Đơn từ form “Đặt trước” trên trang giới thiệu sẽ hiện ở đây."}</Empty>
        ) : (
          <table className="table" style={{ minWidth: 860 }}>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Phụ huynh</th>
                <th>Con 5–17</th>
                <th>Gói</th>
                <th>Trạng thái</th>
                <th className="right">Đổi trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const pk = PACKAGES[p.package] || { label: p.package, tone: "grey" };
                const st = STATUSES[p.status] || { label: p.status || "—", tone: "grey" };
                return (
                  <tr key={p.id}>
                    <td>{formatDateTime(p.createdAt)}</td>
                    <td>
                      <div className="two-line">
                        <span className="strong">{p.name}</span>
                        <span className="small-muted">
                          {p.phone} · {p.email}
                        </span>
                      </div>
                    </td>
                    <td>{p.hasChild5to17 ? "Có" : "Không"}</td>
                    <td>
                      <Badge tone={pk.tone}>{pk.label}</Badge>
                    </td>
                    <td>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </td>
                    <td className="right">
                      <select className="mini-select" value={p.status || "new"} onChange={(e) => changeStatus(p, e.target.value)} aria-label="Đổi trạng thái">
                        {Object.entries(STATUSES).map(([key, v]) => (
                          <option key={key} value={key}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
