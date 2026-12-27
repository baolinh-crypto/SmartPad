import { useMemo, useState } from "react";
import { addDoc, collection, collectionGroup, deleteField, orderBy, query, Timestamp, updateDoc, where } from "firebase/firestore";
import { db } from "../../firebase.js";
import { useLiveQuery } from "../../hooks.js";
import { Badge, Empty, ErrorBox, FilterSelect, Loading, PageHeader } from "../../components/ui.jsx";
import { downloadCsv, EVENT_TYPES, formatDateTime, formatDuration, formatNumber, formatTime, LABELS, padIdOfEvent, POSTURE_LABELS, POSTURE_SIDE, toDate } from "../../utils.js";

// Chữ cho cột "Sự kiện"
function eventTitle(e) {
  switch (e.type) {
    case "bad_posture":
      if ((e.buzzCount || 0) >= 1) return `Rung lần ${e.buzzCount}${e.parentNotified ? " + báo app" : ""}`;
      return `Ngồi lệch · ${POSTURE_LABELS[e.posture] || "không rõ"}`;
    case "break":
      return "Nhắc nghỉ";
    case "session_start":
      return "Bắt đầu phiên học";
    case "session_end":
      return "Kết thúc phiên học";
    case "missed":
      return "Không rung";
    default:
      return e.type || "—";
  }
}

// Chữ cho cột "Lệch so với mốc"
function deviationText(e) {
  if (e.type === "bad_posture") {
    const side = POSTURE_SIDE[e.posture] || POSTURE_LABELS[e.posture] || "";
    return e.deviation != null ? `${side} +${e.deviation} điểm` : side || "—";
  }
  if (e.type === "break" && e.sittingMin != null) return `Ngồi liên tục ${e.sittingMin}′`;
  return "—";
}

// Chữ cho cột "Kết quả"
function resultText(e) {
  if (e.type === "bad_posture") {
    if (e.ongoing) return "Đang diễn ra";
    const notified = toDate(e.notifiedAt);
    // Mốc tính độ trễ: lần rung báo phụ huynh (lần 3 theo gói Basic; dữ liệu cũ là lần 2)
    const alertBuzz = toDate(e.buzz3At || e.buzz2At || e.secondBuzzAt);
    if (notified && alertBuzz) return `Báo đến sau ${formatNumber((notified - alertBuzz) / 1000)} giây`;
    if (e.parentNotified) return "Đã báo phụ huynh";
    if (e.selfCorrected) return `Tự chỉnh sau ${formatDuration(e.durationSec)}`;
    if ((e.buzzCount || 0) >= 1) return "Chưa chỉnh";
    return `Kéo dài ${formatDuration(e.durationSec)}`;
  }
  if (e.type === "session_end") return `Phiên dài ${formatDuration(e.durationSec)}`;
  if (e.type === "missed") return e.note || "Người quan sát ghi nhận bỏ sót";
  return "—";
}

const TYPE_OPTIONS = [{ value: "all", label: "Tất cả" }, ...Object.entries(EVENT_TYPES).map(([value, label]) => ({ value, label }))];
const LABEL_OPTIONS = [
  { value: "all", label: "Tất cả" },
  { value: "none", label: "Chưa gán" },
  { value: "correct", label: "Đúng" },
  { value: "false_alarm", label: "Báo nhầm" },
  { value: "missed", label: "Bỏ sót" },
];

// Ngày dạng "2026-12-17" (cho ô chọn ngày) → khoảng [đầu ngày, cuối ngày]
function dayRange(value) {
  const [y, m, d] = value.split("-").map(Number);
  const start = new Date(y, m - 1, d);
  return [start, new Date(y, m - 1, d + 1)];
}

export default function Events() {
  const [padFilter, setPadFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [labelFilter, setLabelFilter] = useState("all");
  const [day, setDay] = useState(""); // "" = 7 ngày gần nhất
  const [message, setMessage] = useState("");
  const [showMissed, setShowMissed] = useState(false);
  const [missed, setMissed] = useState({ padId: "", at: "", note: "" });

  // Lọc ngày làm ngay trên Firestore (đỡ tải nhiều); lọc đệm / loại / nhãn làm trên trình duyệt
  const events = useLiveQuery(() => {
    const [from, to] = day ? dayRange(day) : [new Date(Date.now() - 7 * 86400000), null];
    const conds = [where("startedAt", ">=", Timestamp.fromDate(from))];
    if (to) conds.push(where("startedAt", "<", Timestamp.fromDate(to)));
    return query(collectionGroup(db, "events"), ...conds, orderBy("startedAt", "desc"));
  }, [day]);

  // Danh sách đệm lấy luôn từ collection pads (để chọn khi thêm sự kiện bỏ sót)
  const pads = useLiveQuery(() => collection(db, "pads"), []);
  const padIds = pads.data.map((p) => p.id).sort();

  const rows = useMemo(
    () =>
      events.data.filter((e) => {
        if (padFilter !== "all" && padIdOfEvent(e) !== padFilter) return false;
        if (typeFilter !== "all" && e.type !== typeFilter) return false;
        if (labelFilter === "none") return e.type === "bad_posture" && !e.label;
        if (labelFilter !== "all" && e.label !== labelFilter) return false;
        return true;
      }),
    [events.data, padFilter, typeFilter, labelFilter]
  );
  const unlabelled = events.data.filter((e) => e.type === "bad_posture" && !e.label).length;

  async function setLabel(ev, label) {
    setMessage("");
    let labelNote = "";
    if (label === "false_alarm") {
      // Hỏi thêm lý do báo nhầm (vd. "nghiêng lấy đồ"); bấm Hủy = không gán nhãn
      const note = window.prompt("Lý do báo nhầm (không bắt buộc), vd. nghiêng lấy đồ:", "");
      if (note === null) return;
      labelNote = note.trim();
    }
    try {
      await updateDoc(ev.ref, { label, labelNote });
    } catch (err) {
      setMessage("Không lưu được nhãn: " + err.message);
    }
  }

  async function clearLabel(ev) {
    try {
      // deleteField() xóa hẳn trường khỏi document
      await updateDoc(ev.ref, { label: deleteField(), labelNote: deleteField() });
    } catch (err) {
      setMessage("Không xóa được nhãn: " + err.message);
    }
  }

  async function addMissed(e) {
    e.preventDefault();
    if (!missed.padId || !missed.at) {
      setMessage("Chọn đệm và thời điểm cho sự kiện bỏ sót.");
      return;
    }
    try {
      await addDoc(collection(db, "pads", missed.padId, "events"), {
        type: "missed",
        startedAt: Timestamp.fromDate(new Date(missed.at)),
        note: missed.note.trim() || "Người quan sát ghi nhận trẻ lệch nhưng đệm không rung",
        label: "missed",
      });
      setMessage(`Đã thêm sự kiện bỏ sót cho ${missed.padId}.`);
      setMissed({ padId: "", at: "", note: "" });
      setShowMissed(false);
    } catch (err) {
      setMessage("Không thêm được: " + err.message);
    }
  }

  function exportCsv() {
    downloadCsv(
      `smartpad-su-kien-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Thời điểm", "Đệm", "Loại", "Sự kiện", "Lệch so với mốc", "Kết quả", "Nhãn", "Ghi chú nhãn"],
      rows.map((e) => [
        formatDateTime(e.startedAt),
        padIdOfEvent(e),
        e.type,
        eventTitle(e),
        deviationText(e),
        resultText(e),
        e.label ? LABELS[e.label]?.label || e.label : "",
        e.labelNote || "",
      ])
    );
  }

  function labelCell(e) {
    if (e.type === "missed") return <Badge tone="grey">Bỏ sót (thêm tay)</Badge>;
    if (e.type !== "bad_posture") return <span className="muted2">Không cần nhãn</span>;
    if (e.label) {
      const info = LABELS[e.label] || { label: e.label, tone: "grey" };
      return (
        <div className="label-cell">
          <Badge tone={info.tone}>
            {info.label}
            {e.labelNote ? ` · ${e.labelNote}` : ""}
          </Badge>
          <button type="button" className="link-btn link-small" onClick={() => clearLabel(e)} title="Xóa nhãn để gán lại">
            Sửa
          </button>
        </div>
      );
    }
    return (
      <div className="label-btns">
        <button type="button" className="chip-btn chip-teal" onClick={() => setLabel(e, "correct")}>
          Đúng
        </button>
        <button type="button" className="chip-btn chip-rust" onClick={() => setLabel(e, "false_alarm")}>
          Báo nhầm
        </button>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Nhật ký sự kiện"
        subtitle={`Gán nhãn đúng / nhầm để tính độ tin cậy · ${events.loading ? "..." : unlabelled} sự kiện chưa gán nhãn${day ? "" : " · 7 ngày gần nhất"}`}
      >
        <button type="button" className="btn btn-primary" onClick={exportCsv} disabled={!rows.length}>
          Xuất CSV
        </button>
      </PageHeader>

      <div className="filters">
        <FilterSelect label="Đệm" value={padFilter} onChange={setPadFilter} options={[{ value: "all", label: "Tất cả" }, ...padIds.map((id) => ({ value: id, label: id }))]} />
        <FilterSelect label="Loại" value={typeFilter} onChange={setTypeFilter} options={TYPE_OPTIONS} />
        <FilterSelect label="Nhãn" value={labelFilter} onChange={setLabelFilter} options={LABEL_OPTIONS} />
        <label className="filter-select filter-date">
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Chọn ngày" />
        </label>
        {day && (
          <button type="button" className="link-btn" onClick={() => setDay("")}>
            Bỏ lọc ngày
          </button>
        )}
        <span className="filters-spacer" />
        <button type="button" className="link-btn" onClick={() => setShowMissed(!showMissed)}>
          + thêm sự kiện bỏ sót
        </button>
      </div>

      {showMissed && (
        <form className="note-box inline-form" onSubmit={addMissed}>
          <label className="inline-field">
            Đệm
            <select value={missed.padId} onChange={(e) => setMissed({ ...missed, padId: e.target.value })}>
              <option value="">Chọn đệm...</option>
              {padIds.map((id) => (
                <option key={id}>{id}</option>
              ))}
            </select>
          </label>
          <label className="inline-field">
            Thời điểm
            <input type="datetime-local" value={missed.at} onChange={(e) => setMissed({ ...missed, at: e.target.value })} />
          </label>
          <label className="inline-field inline-grow">
            Ghi chú
            <input type="text" placeholder="vd. Người quan sát ghi nhận trẻ lệch > 3′" value={missed.note} onChange={(e) => setMissed({ ...missed, note: e.target.value })} />
          </label>
          <button type="submit" className="btn btn-dark btn-sm">
            Lưu
          </button>
        </form>
      )}

      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={events.error} />

      <div className="card card-table">
        {events.loading ? (
          <Loading />
        ) : !rows.length ? (
          <Empty>{events.data.length ? "Không có sự kiện nào khớp bộ lọc." : "Chưa có sự kiện nào trong khoảng thời gian này."}</Empty>
        ) : (
          <table className="table table-tight" style={{ minWidth: 820 }}>
            <thead>
              <tr>
                <th>Thời điểm</th>
                <th>Đệm</th>
                <th>Sự kiện</th>
                <th>Lệch so với mốc</th>
                <th>Kết quả</th>
                <th>Nhãn quan sát</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.ref.path}>
                  {/* Khi xem nhiều ngày thì hiện cả ngày, xem 1 ngày thì chỉ giờ như thiết kế */}
                  <td title={formatDateTime(e.startedAt)}>{day ? formatTime(e.startedAt) : formatDateTime(e.startedAt)}</td>
                  <td>{padIdOfEvent(e)}</td>
                  <td className="strong">{eventTitle(e)}</td>
                  <td>{deviationText(e)}</td>
                  <td>{resultText(e)}</td>
                  <td>{labelCell(e)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <span className="footnote">
        Nhãn do người quan sát gán sau mỗi phiên. Tổng quan thử nghiệm dùng các nhãn này để tính tỉ lệ báo nhầm và bỏ sót.
      </span>
    </>
  );
}
