import { collection, orderBy, query, updateDoc } from "firebase/firestore";
import { useState } from "react";
import { db } from "../../firebase.js";
import { useLiveQuery } from "../../hooks.js";
import { Badge, Empty, ErrorBox, Loading, Metric, PageHeader } from "../../components/ui.jsx";
import { formatDayMonth, percent, priceValue } from "../../utils.js";

// Số suất đệm của đợt thử nghiệm hiện tại (sửa ở đây nếu nhóm có thêm đệm)
const TRIAL_SLOTS = 5;

// Các trạng thái của một đăng ký + bước tiếp theo gợi ý
const STATUSES = {
  new: { label: "Mới", tone: "blue", next: { to: "called", text: "Đánh dấu đã gọi" } },
  called: { label: "Đã gọi", tone: "yellow", next: { to: "received", text: "Đánh dấu đã nhận đệm" } },
  waitlist: { label: "Đã gọi · danh sách chờ", tone: "yellow", next: { to: "received", text: "Mời đợt sau" } },
  received: { label: "Đã nhận đệm", tone: "teal", next: null },
  out_of_range: { label: "Ngoài độ tuổi V1", tone: "grey", next: { to: "later", text: "Lưu cho phase sau" } },
  later: { label: "Lưu cho phase sau", tone: "grey", next: null },
};

export default function Signups() {
  // Đăng ký mới nhất lên đầu
  const signups = useLiveQuery(() => query(collection(db, "signups"), orderBy("createdAt", "desc")), []);
  const [message, setMessage] = useState("");
  const list = signups.data;

  const contacted = list.filter((s) => s.status && s.status !== "new").length;
  const received = list.filter((s) => s.status === "received").length;
  const highPrice = list.filter((s) => priceValue(s.price) >= 1290000).length;

  async function changeStatus(s, status) {
    setMessage("");
    try {
      await updateDoc(s.ref, { status });
    } catch (err) {
      setMessage("Không đổi được trạng thái: " + err.message);
    }
  }

  return (
    <>
      <PageHeader title="Đăng ký (form cũ)" subtitle="Dữ liệu từ form đăng ký bản trước trên trang giới thiệu" />

      <div className="metric-grid metric-grid-sm">
        <Metric small label="Tổng đăng ký" value={signups.loading ? "…" : list.length} />
        <Metric small label="Đã liên hệ" value={signups.loading ? "…" : contacted} />
        <Metric small label="Đã nhận đệm" value={signups.loading ? "…" : `${received} / ${TRIAL_SLOTS} suất`} />
        <Metric small dark label="Chọn mức 1.290.000đ trở lên" value={signups.loading ? "…" : percent(highPrice, list.length)} />
      </div>

      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={signups.error} />

      <div className="card card-table">
        {signups.loading ? (
          <Loading />
        ) : !list.length ? (
          <Empty>Chưa có đăng ký nào. Đăng ký từ form “Tham gia dùng thử” trên trang giới thiệu sẽ hiện ở đây.</Empty>
        ) : (
          <table className="table" style={{ minWidth: 820 }}>
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Phụ huynh</th>
                <th>Tuổi con</th>
                <th>Mức giá chọn</th>
                <th>Trạng thái</th>
                <th className="right">Bước tiếp</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const st = STATUSES[s.status] || { label: s.status || "—", tone: "grey", next: null };
                return (
                  <tr key={s.id}>
                    <td>{formatDayMonth(s.createdAt)}</td>
                    <td>
                      <div className="two-line">
                        <span className="strong">{s.name}</span>
                        <span className="small-muted">{s.contact}</span>
                        {s.note && <span className="small-muted note-line">“{s.note}”</span>}
                      </div>
                    </td>
                    <td>{s.childAge ?? "—"}</td>
                    <td>{s.price || "—"}</td>
                    <td>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </td>
                    <td className="right">
                      <div className="next-step">
                        {st.next && (
                          <button type="button" className="link-btn" onClick={() => changeStatus(s, st.next.to)}>
                            {st.next.text}
                          </button>
                        )}
                        {/* Ô chọn để đổi sang bất kỳ trạng thái nào */}
                        <select className="mini-select" value={s.status || "new"} onChange={(e) => changeStatus(s, e.target.value)} aria-label="Đổi trạng thái">
                          {Object.entries(STATUSES).map(([key, v]) => (
                            <option key={key} value={key}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </div>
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
