import { useState } from "react";
import { addDoc, collection, doc, updateDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase.js";
import { useAdmin } from "../../auth.jsx";
import { useLiveDoc, useLiveQuery } from "../../hooks.js";
import { Badge, Empty, ErrorBox, Loading, PageHeader } from "../../components/ui.jsx";
import { timeAgo } from "../../utils.js";

// Trạng thái đối tác → màu nhãn (chữ khác sẽ hiện màu xám)
const PARTNER_TONES = {
  "Đang triển khai": "teal",
  "Đang bán": "teal",
  "Dùng thử": "blue",
  "Đang đàm phán": "yellow",
  "Tạm dừng": "grey",
};
// Trạng thái tích hợp → màu nhãn
const INTEGRATION_TONES = { "Hoạt động": "teal", "Đang thử nghiệm": "yellow", "Tạm dừng": "grey", "Lỗi": "rust" };

const EMPTY_FORM = { name: "", type: "", model: "", pads: "", status: "Đang đàm phán" };

export default function Partners() {
  const { isAdmin } = useAdmin();
  const navigate = useNavigate();
  const partners = useLiveQuery(() => collection(db, "partners"), []);
  const integrations = useLiveDoc(doc(db, "config", "integrations"), "config/integrations");
  const [form, setForm] = useState(null); // null = đóng; có id = đang sửa
  const [message, setMessage] = useState("");

  const list = [...partners.data].sort((a, b) => (a.name || "").localeCompare(b.name || "", "vi"));
  const cfg = integrations.data;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function save(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setMessage("Nhập tên đối tác.");
      return;
    }
    // Ô "Đệm" để trống = chưa có (null)
    const data = {
      name: form.name.trim(),
      type: form.type.trim(),
      model: form.model.trim(),
      pads: form.pads === "" ? null : Number(form.pads),
      status: form.status,
    };
    try {
      if (form.id) await updateDoc(doc(db, "partners", form.id), data);
      else await addDoc(collection(db, "partners"), data);
      setMessage(form.id ? "Đã cập nhật đối tác." : "Đã thêm đối tác.");
      setForm(null);
    } catch (err) {
      setMessage("Không lưu được: " + err.message);
    }
  }

  return (
    <>
      <PageHeader title="Đối tác & tích hợp" subtitle="Kênh B2B và kết nối hệ sinh thái VIKA">
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={() => setForm(form ? null : EMPTY_FORM)}>
            + Thêm đối tác
          </button>
        )}
      </PageHeader>

      {form && (
        <form className="note-box inline-form" onSubmit={save}>
          <label className="inline-field inline-grow">
            Đối tác
            <input type="text" value={form.name} onChange={set("name")} placeholder="vd. Trung tâm học thêm A" />
          </label>
          <label className="inline-field">
            Loại
            <input type="text" value={form.type} onChange={set("type")} placeholder="Trung tâm học thêm" />
          </label>
          <label className="inline-field">
            Hình thức
            <input type="text" value={form.model} onChange={set("model")} placeholder="Thuê đệm theo lớp" />
          </label>
          <label className="inline-field inline-narrow">
            Đệm
            <input type="number" min="0" value={form.pads} onChange={set("pads")} />
          </label>
          <label className="inline-field">
            Trạng thái
            <select value={form.status} onChange={set("status")}>
              {Object.keys(PARTNER_TONES).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-dark btn-sm">
            {form.id ? "Lưu thay đổi" : "Thêm"}
          </button>
          <button type="button" className="link-btn" onClick={() => setForm(null)}>
            Hủy
          </button>
        </form>
      )}
      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={partners.error || integrations.error} />

      <div className="split">
        <div className="card card-table split-main split-wide">
          {partners.loading ? (
            <Loading />
          ) : !list.length ? (
            <Empty>Chưa có đối tác nào{isAdmin ? " – bấm “+ Thêm đối tác” để thêm." : "."}</Empty>
          ) : (
            <table className="table" style={{ minWidth: 600 }}>
              <thead>
                <tr>
                  <th>Đối tác</th>
                  <th>Loại</th>
                  <th>Hình thức</th>
                  <th>Đệm</th>
                  <th>Trạng thái</th>
                  {isAdmin && <th />}
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td className="strong">{p.name}</td>
                    <td>{p.type || "—"}</td>
                    <td>{p.model || "—"}</td>
                    <td>{p.pads ?? "—"}</td>
                    <td>
                      <Badge tone={PARTNER_TONES[p.status] || "grey"}>{p.status || "—"}</Badge>
                    </td>
                    {isAdmin && (
                      <td className="right">
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setForm({ id: p.id, name: p.name || "", type: p.type || "", model: p.model || "", pads: p.pads ?? "", status: p.status || "Đang đàm phán" })}
                        >
                          Sửa
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="side-stack">
          <div className="card panel panel-tight">
            <span className="card-title">Tích hợp API</span>
            {integrations.loading ? (
              <Loading />
            ) : !cfg?.items?.length ? (
              <span className="small-muted">Chưa cấu hình tích hợp nào (doc config/integrations).</span>
            ) : (
              cfg.items.map((it) => (
                <div key={it.name} className="integration-row">
                  <span>{it.name}</span>
                  <Badge tone={INTEGRATION_TONES[it.status] || "grey"}>{it.status}</Badge>
                </div>
              ))
            )}
            <span className="small-muted">
              Đồng bộ gần nhất: {cfg?.lastSync ? timeAgo(cfg.lastSync) : "chưa có"} · chỉ gửi thời gian học, không gửi dữ liệu cá nhân của trẻ
            </span>
          </div>
          <div className="dark-card">
            <span className="card-title">Mô hình AI nhận diện</span>
            <span className="dark-card-text">
              {cfg?.modelVersion ? `Phiên bản ${cfg.modelVersion}` : "Chưa có phiên bản"} · đã cá nhân hóa cho {cfg?.personalizedKids ?? 0} trẻ
            </span>
            {/* Độ chính xác hiện tính từ nhãn sự kiện ở trang Tổng quan */}
            <button type="button" className="btn btn-peach" onClick={() => navigate("/admin")}>
              Xem phiên bản và độ chính xác
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
