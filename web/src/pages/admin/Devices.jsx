import { useState } from "react";
import { doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase.js";
import { useAdmin } from "../../auth.jsx";
import { useFamilies, useNow } from "../../hooks.js";
import { Badge, Empty, ErrorBox, Loading, PageHeader } from "../../components/ui.jsx";
import { childAge, dayAgo, familyCodeOf, isPadOnline, timeAgo } from "../../utils.js";

const CORNERS = [
  { key: "fl", label: "Trước trái" },
  { key: "fr", label: "Trước phải" },
  { key: "bl", label: "Sau trái" },
  { key: "br", label: "Sau phải" },
];

// Tỉ lệ tải từng phía (%), từ 4 số đo fl, fr, bl, br
function sideShares(p) {
  const v = (k) => Number(p?.[k]) || 0;
  const total = v("fl") + v("fr") + v("bl") + v("br");
  if (!total) return null;
  const pct = (x) => (x / total) * 100;
  return {
    total,
    corners: { fl: pct(v("fl")), fr: pct(v("fr")), bl: pct(v("bl")), br: pct(v("br")) },
    left: pct(v("fl") + v("bl")),
    right: pct(v("fr") + v("br")),
    front: pct(v("fl") + v("fr")),
    back: pct(v("bl") + v("br")),
  };
}

const SIDE_TEXT = { left: "trái", right: "phải", front: "trước", back: "sau" };
const SIDE_CORNERS = { left: ["fl", "bl"], right: ["fr", "br"], front: ["fl", "fr"], back: ["bl", "br"] };

// So sánh lực hiện tại với mốc (baseline): tìm phía lệch nhiều nhất
function deviationInfo(pad) {
  const now = sideShares(pad.current?.pressure);
  if (!now) return { now: null };
  const base = sideShares(pad.baseline);
  if (!base) return { now, text: "Chưa có mốc hiệu chuẩn để so sánh.", tone: "muted" };
  let worst = null;
  for (const side of ["left", "right", "front", "back"]) {
    const diff = now[side] - base[side];
    if (!worst || diff > worst.diff) worst = { side, diff };
  }
  // Lệch dưới 8 điểm phần trăm coi như cân bằng
  if (worst.diff < 8) {
    return { now, text: `Cân bằng so với mốc (trái ${Math.round(now.left)}%, mốc ${Math.round(base.left)}%)`, tone: "good" };
  }
  return {
    now,
    tone: "bad",
    heavy: SIDE_CORNERS[worst.side],
    text: `Đang lệch ${SIDE_TEXT[worst.side]}: ${Math.round(now[worst.side])}% tải bên ${SIDE_TEXT[worst.side]} (mốc ${Math.round(base[worst.side])}%)`,
  };
}

export default function Devices() {
  const { isAdmin } = useAdmin();
  const now = useNow(5000);
  const { users, pads, loading, error } = useFamilies();
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [target, setTarget] = useState({ uid: "", childId: "" });
  const [adding, setAdding] = useState(false);
  const [newPadId, setNewPadId] = useState("");

  const userById = Object.fromEntries(users.map((u) => [u.id, u]));
  const onlineCount = pads.filter((p) => isPadOnline(p, now)).length;
  const sorted = [...pads].sort((a, b) => a.id.localeCompare(b.id));
  const selected = sorted.find((p) => p.id === selectedId) || sorted[0];

  // "GD-01 · An, 8t" cho cột Gia đình · Con
  function familyText(pad) {
    if (!pad.ownerId) return null;
    const owner = userById[pad.ownerId];
    const child = owner?.children.find((c) => c.id === pad.childId);
    const age = childAge(child);
    const childText = child ? `${child.name}${age != null ? `, ${age}t` : ""}` : "chưa chọn con";
    return `${owner ? familyCodeOf(owner) : pad.ownerId.slice(0, 6)} · ${childText}`;
  }

  async function run(action, okText) {
    setMessage("");
    try {
      await action();
      setMessage(okText);
    } catch (err) {
      setMessage("Không thực hiện được: " + (err.code === "permission-denied" ? "bạn không có quyền." : err.message));
    }
  }

  function recalibrate() {
    if (!window.confirm(`Gửi yêu cầu hiệu chuẩn lại cho đệm ${selected.id}?`)) return;
    // Đệm đọc trường command và tự lấy mốc mới khi con ngồi cân bằng
    run(() => updateDoc(doc(db, "pads", selected.id), { command: { type: "recalibrate", at: serverTimestamp() } }), "Đã gửi yêu cầu hiệu chuẩn lại.");
  }

  function unassign() {
    if (!window.confirm(`Gỡ đệm ${selected.id} khỏi gia đình hiện tại? Phụ huynh sẽ không xem được đệm này nữa.`)) return;
    run(() => updateDoc(doc(db, "pads", selected.id), { ownerId: null, childId: null }), "Đã gỡ đệm khỏi gia đình.");
  }

  function assign(e) {
    e.preventDefault();
    if (!target.uid) return;
    const owner = userById[target.uid];
    if (!window.confirm(`Gán đệm ${selected.id} cho gia đình ${familyCodeOf(owner)}?`)) return;
    run(
      () => updateDoc(doc(db, "pads", selected.id), { ownerId: target.uid, childId: target.childId || null }),
      "Đã gán đệm sang gia đình mới."
    ).then(() => setAssigning(false));
  }

  function addPad(e) {
    e.preventDefault();
    const id = newPadId.trim().toUpperCase();
    if (!/^SP-\d{4}$/.test(id)) {
      setMessage("Mã đệm phải có dạng SP-0001.");
      return;
    }
    if (pads.some((p) => p.id === id)) {
      setMessage(`Đệm ${id} đã có.`);
      return;
    }
    // Đệm mới trong kho: chưa gán gia đình nào
    run(
      () =>
        setDoc(doc(db, "pads", id), {
          ownerId: null,
          childId: null,
          name: `Đệm ${id}`,
          model: "SmartPad v1",
          firmware: "",
          features: ["posture", "sit_timer", "temperature", "vibration"],
          online: false,
        }),
      `Đã thêm đệm ${id} vào kho.`
    ).then(() => {
      setAdding(false);
      setNewPadId("");
    });
  }

  const dev = selected ? deviationInfo(selected) : null;
  const owner = selected?.ownerId ? userById[selected.ownerId] : null;
  const ownerChild = owner?.children.find((c) => c.id === selected.childId);
  const targetUser = userById[target.uid];

  return (
    <>
      <PageHeader
        title="Gia đình & đệm"
        subtitle={loading ? "Đang tải..." : `${pads.length} đệm · ${onlineCount} online · ${pads.length - onlineCount} offline`}
      >
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={() => setAdding(!adding)}>
            + Thêm đệm mới
          </button>
        )}
      </PageHeader>

      {adding && (
        <form className="note-box inline-form" onSubmit={addPad}>
          <label className="inline-field">
            Mã đệm
            <input type="text" placeholder="SP-0002" value={newPadId} onChange={(e) => setNewPadId(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-dark btn-sm">
            Lưu đệm
          </button>
          <button type="button" className="link-btn" onClick={() => setAdding(false)}>
            Hủy
          </button>
        </form>
      )}
      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={error} />

      <div className="split">
        <div className="card card-table split-main">
          {loading ? (
            <Loading />
          ) : !pads.length ? (
            <Empty>Chưa có đệm nào. Đệm xuất hiện ở đây sau khi phụ huynh ghép đôi trong app.</Empty>
          ) : (
            <table className="table" style={{ minWidth: 560 }}>
              <thead>
                <tr>
                  <th>Mã đệm</th>
                  <th>Gia đình · Con</th>
                  <th>Gửi dữ liệu cuối</th>
                  <th>Hiệu chuẩn</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => {
                  const fam = familyText(p);
                  const online = isPadOnline(p, now);
                  const calibrated = p.calibratedAt || p.baseline?.at;
                  return (
                    <tr key={p.id} className={`clickable${selected?.id === p.id ? " selected" : ""}`} onClick={() => setSelectedId(p.id)}>
                      <td className="bold">{p.id}</td>
                      <td className={fam ? "" : "muted2"}>{fam || "Chưa gán"}</td>
                      <td className={p.lastSeen ? "" : "muted2"}>{p.lastSeen ? timeAgo(p.lastSeen, now) : "—"}</td>
                      <td className={calibrated ? "" : "muted2"}>{calibrated ? dayAgo(calibrated, now) : "—"}</td>
                      <td>
                        {!p.ownerId && !online ? (
                          <Badge tone="grey">Trong kho</Badge>
                        ) : online ? (
                          <Badge tone="teal">Online</Badge>
                        ) : (
                          <Badge tone="rust">Offline</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {selected && (
          <div className="card detail-panel">
            <div className="detail-head">
              <span className="detail-title">{selected.id}</span>
              <span className="small-muted">{selected.firmware ? `Firmware ${selected.firmware}` : selected.model || ""}</span>
            </div>
            <span className="detail-sub">
              {owner
                ? `Gắn với ${familyCodeOf(owner)} · ${owner.parentName || owner.email || ""}${
                    ownerChild ? ` · con: ${ownerChild.name}${childAge(ownerChild) != null ? `, ${childAge(ownerChild)} tuổi` : ""}` : ""
                  }`
                : "Chưa gán gia đình nào"}
            </span>
            <span className="detail-label">Lực 4 góc lúc này</span>
            {dev?.now ? (
              <>
                <div className="corner-grid">
                  {CORNERS.map((c) => {
                    const hot = dev.heavy?.includes(c.key);
                    return (
                      <div key={c.key} className={`corner${hot ? " corner-hot" : ""}`}>
                        <span className="corner-label">{c.label}</span>
                        <span className="corner-value">{Math.round(dev.now.corners[c.key])}%</span>
                      </div>
                    );
                  })}
                </div>
                <span className={`dev-text dev-${dev.tone}`}>{dev.text}</span>
                {!isPadOnline(selected, now) && <span className="small-muted">Số liệu lần gửi cuối ({timeAgo(selected.lastSeen, now)}).</span>}
              </>
            ) : (
              <Empty>Đệm chưa gửi số đo lực nào.</Empty>
            )}

            {isAdmin ? (
              <div className="detail-buttons">
                <button type="button" className="btn btn-dark" onClick={recalibrate}>
                  Yêu cầu hiệu chuẩn lại
                </button>
                {selected.command?.type === "recalibrate" && (
                  <span className="small-muted">Đã gửi yêu cầu hiệu chuẩn {selected.command.at ? timeAgo(selected.command.at, now) : "vừa xong"}.</span>
                )}
                <button type="button" className="btn btn-outline" onClick={() => setAssigning(!assigning)}>
                  Gán sang gia đình khác
                </button>
                {assigning && (
                  <form className="assign-form" onSubmit={assign}>
                    <select value={target.uid} onChange={(e) => setTarget({ uid: e.target.value, childId: "" })}>
                      <option value="">Chọn gia đình...</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {familyCodeOf(u)} · {u.parentName || u.email}
                        </option>
                      ))}
                    </select>
                    <select value={target.childId} onChange={(e) => setTarget({ ...target, childId: e.target.value })} disabled={!targetUser}>
                      <option value="">Chọn con (không bắt buộc)</option>
                      {targetUser?.children.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-dark btn-sm" disabled={!target.uid}>
                      Xác nhận gán
                    </button>
                  </form>
                )}
                {selected.ownerId && (
                  <button type="button" className="btn btn-danger-outline" onClick={unassign}>
                    Gỡ khỏi gia đình
                  </button>
                )}
              </div>
            ) : (
              <span className="small-muted">Thành viên nhóm chỉ được xem. Quản trị viên mới hiệu chuẩn / gán lại đệm.</span>
            )}
          </div>
        )}
      </div>
    </>
  );
}
