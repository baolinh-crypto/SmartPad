import { useState } from "react";
import { collection, doc, setDoc } from "firebase/firestore";
import { db } from "../../firebase.js";
import { useAdmin } from "../../auth.jsx";
import { useLiveDoc, useLiveQuery } from "../../hooks.js";
import { Empty, ErrorBox, Loading, Metric, PageHeader } from "../../components/ui.jsx";
import { formatNumber, PRICE_OPTIONS } from "../../utils.js";

export default function Survey() {
  const { isAdmin } = useAdmin();
  const surveys = useLiveQuery(() => collection(db, "surveys"), []);
  const users = useLiveQuery(() => collection(db, "users"), []);
  const config = useLiveDoc(doc(db, "config", "survey"), "config/survey");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");

  const list = surveys.data;
  const n = list.length;
  const count = (fn) => list.filter(fn).length;
  const avgSatisfaction = n ? list.reduce((s, x) => s + (Number(x.satisfaction) || 0), 0) / n : null;

  // Đếm số phiếu theo từng mức giá: 3 mức của bộ đệm trước, các lựa chọn khác (vd. trả theo tháng) sau
  const priceCounts = {};
  list.forEach((x) => {
    const key = x.price || "Không trả lời";
    priceCounts[key] = (priceCounts[key] || 0) + 1;
  });
  const priceRows = [
    ...PRICE_OPTIONS.map((p) => ({ label: p, count: priceCounts[p] || 0, other: false })),
    ...Object.keys(priceCounts)
      .filter((p) => !PRICE_OPTIONS.includes(p))
      .map((p) => ({ label: p, count: priceCounts[p], other: true })),
  ];

  const questions = config.data?.questions || [];

  function startEdit() {
    setDraft(questions.join("\n"));
    setEditing(true);
    setMessage("");
  }

  async function saveQuestions() {
    // Mỗi dòng trong ô soạn thảo = 1 câu hỏi; bỏ dòng trống
    const next = draft.split("\n").map((s) => s.trim()).filter(Boolean);
    try {
      await setDoc(doc(db, "config", "survey"), { questions: next }, { merge: true });
      setEditing(false);
      setMessage("Đã lưu câu hỏi.");
    } catch (err) {
      setMessage("Không lưu được: " + err.message);
    }
  }

  const loading = surveys.loading;
  const of = (x) => (loading ? "…" : n ? `${x} / ${n}` : "—");

  return (
    <>
      <PageHeader
        title="Khảo sát sau dùng thử"
        subtitle={loading || users.loading ? "Đang tải..." : `${n} / ${users.data.length} gia đình đã trả lời`}
      >
        {isAdmin && !editing && (
          <button type="button" className="btn btn-outline" onClick={startEdit}>
            Sửa câu hỏi
          </button>
        )}
      </PageHeader>

      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={surveys.error || config.error} />

      <div className="metric-grid metric-grid-sm">
        <Metric small label="Muốn dùng tiếp" value={of(count((x) => x.continueUse))} />
        <Metric small label="Hài lòng (1–5)" value={loading ? "…" : avgSatisfaction == null ? "—" : formatNumber(avgSatisfaction, 1)} />
        <Metric small label="Trẻ thấy rung khó chịu" value={of(count((x) => x.buzzUncomfortable))} />
        <Metric small label="Thông báo quá nhiều" value={of(count((x) => x.tooManyNotifications))} />
      </div>

      <div className="two-col">
        <div className="card panel">
          <span className="panel-title">Mức giá sẵn sàng trả cho bộ đệm</span>
          {loading ? (
            <Loading />
          ) : !n ? (
            <Empty>Chưa có phiếu khảo sát nào.</Empty>
          ) : (
            priceRows.map((r) => (
              <div key={r.label} className="bar-row">
                <span className="bar-label">{r.label}</span>
                <div className="bar-track">
                  {/* Độ dài thanh = số phiếu / tổng số phiếu */}
                  <div className={`bar-fill${r.other ? " bar-rust" : ""}`} style={{ width: `${(r.count / n) * 100}%` }} />
                </div>
                <span className="bar-count">{r.count}</span>
              </div>
            ))
          )}
        </div>

        <div className="card panel">
          <span className="panel-title">Câu hỏi trong phiếu</span>
          {config.loading ? (
            <Loading />
          ) : editing ? (
            <>
              <textarea className="question-editor" rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} />
              <span className="small-muted">Mỗi dòng là một câu hỏi.</span>
              <div className="row-gap">
                <button type="button" className="btn btn-dark btn-sm" onClick={saveQuestions}>
                  Lưu câu hỏi
                </button>
                <button type="button" className="link-btn" onClick={() => setEditing(false)}>
                  Hủy
                </button>
              </div>
            </>
          ) : questions.length ? (
            <ol className="question-list">
              {questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
          ) : (
            <Empty>Chưa có câu hỏi nào{isAdmin ? " – bấm “Sửa câu hỏi” để thêm." : "."}</Empty>
          )}
          <span className="footnote">Câu hỏi bám theo tiêu chí kiểm chứng trong file ý tưởng.</span>
        </div>
      </div>
    </>
  );
}
