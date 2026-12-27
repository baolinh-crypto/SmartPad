import { collection, orderBy, query, updateDoc } from "firebase/firestore";
import { useState } from "react";
import { db } from "../../firebase.js";
import { useLiveQuery } from "../../hooks.js";
import { Badge, Empty, ErrorBox, FilterSelect, Loading, Metric, PageHeader } from "../../components/ui.jsx";
import { downloadCsv, formatDateTime } from "../../utils.js";
import { STATUSES } from "./Preorders.jsx";

// Số gia đình được chọn tham gia trải nghiệm (theo nội dung trên trang giới thiệu)
const TRIAL_SLOTS = 30;
const STATUS_FILTER = [{ value: "all", label: "Tất cả" }, ...Object.entries(STATUSES).map(([value, v]) => ({ value, label: v.label }))];

export default function TrialSignups() {
  // Đăng ký mới nhất lên đầu
  const signups = useLiveQuery(() => query(collection(db, "trialSignups"), orderBy("createdAt", "desc")), []);
  const [status, setStatus] = useState("all");
  const [message, setMessage] = useState("");
  const all = signups.data;
  const list = status === "all" ? all : all.filter((s) => (s.status || "new") === status);
  const count = (fn) => (signups.loading ? "…" : all.filter(fn).length);

  async function changeStatus(s, next) {
    setMessage("");
    try {
      await updateDoc(s.ref, { status: next });
    } catch (err) {
      setMessage("Không đổi được trạng thái: " + err.message);
    }
  }

  function exportCsv() {
    downloadCsv(
      `smartpad-dang-ky-dung-thu-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Thời gian", "Họ và tên cha mẹ/người giám hộ", "Số điện thoại", "Email", "Địa chỉ", "Tuổi trẻ", "Cân nặng (kg)", "Trạng thái"],
      list.map((s) => [
        formatDateTime(s.createdAt),
        s.parentName,
        s.phone,
        s.email,
        s.address,
        s.childAge,
        s.childWeightKg,
        STATUSES[s.status]?.label || s.status,
      ]),
    );
  }

  return (
    <>
      <PageHeader title="Đăng ký dùng thử" subtitle={`Chương trình trải nghiệm miễn phí · chọn ngẫu nhiên ${TRIAL_SLOTS} gia đình`}>
        <FilterSelect label="Trạng thái" value={status} onChange={setStatus} options={STATUS_FILTER} />
        <button type="button" className="btn btn-primary" onClick={exportCsv} disabled={!list.length}>
          Xuất CSV
        </button>
      </PageHeader>

      <div className="metric-grid metric-grid-sm">
        <Metric small label="Tổng đăng ký" value={count(() => true)} />
        <Metric small label="Đã gọi" value={count((s) => s.status === "called")} />
        <Metric small dark label="Đã chốt" value={signups.loading ? "…" : `${all.filter((s) => s.status === "closed").length} / ${TRIAL_SLOTS}`} />
        <Metric small label="Hủy" value={count((s) => s.status === "cancelled")} />
      </div>

      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={signups.error} />

      <div className="card card-table">
        {signups.loading ? (
          <Loading />
        ) : !list.length ? (
          <Empty>{all.length ? "Không có đăng ký nào ở trạng thái này." : "Chưa có đăng ký nào. Đăng ký từ nút “Đăng ký dùng thử” trên trang giới thiệu sẽ hiện ở đây."}</Empty>
        ) : (
          <table className="table" style={{ minWidth: 960 }}>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Phụ huynh</th>
                <th>Địa chỉ</th>
                <th>Tuổi trẻ</th>
                <th>Cân nặng</th>
                <th>Trạng thái</th>
                <th className="right">Đổi trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const st = STATUSES[s.status] || { label: s.status || "—", tone: "grey" };
                return (
                  <tr key={s.id}>
                    <td>{formatDateTime(s.createdAt)}</td>
                    <td>
                      <div className="two-line">
                        <span className="strong">{s.parentName}</span>
                        <span className="small-muted">
                          {s.phone} · {s.email}
                        </span>
                      </div>
                    </td>
                    <td style={{ maxWidth: 260 }}>{s.address}</td>
                    <td>{s.childAge}</td>
                    <td>{s.childWeightKg} kg</td>
                    <td>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </td>
                    <td className="right">
                      <select className="mini-select" value={s.status || "new"} onChange={(e) => changeStatus(s, e.target.value)} aria-label="Đổi trạng thái">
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
