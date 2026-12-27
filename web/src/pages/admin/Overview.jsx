import { useMemo, useState } from "react";
import { collectionGroup, orderBy, query, Timestamp, where } from "firebase/firestore";
import { db } from "../../firebase.js";
import { useFamilies, useLiveQuery, useNow } from "../../hooks.js";
import { Badge, Empty, ErrorBox, FilterSelect, Loading, Metric, PageHeader } from "../../components/ui.jsx";
import { childAge, downloadCsv, familyCodeOf, formatNumber, isPadOnline, median, padIdOfEvent, percent, toDate } from "../../utils.js";

const RANGES = [
  { value: "7", label: "7 ngày qua" },
  { value: "30", label: "30 ngày qua" },
  { value: "90", label: "90 ngày qua" },
  { value: "all", label: "Toàn bộ" },
];

// Tính các chỉ số từ danh sách sự kiện (dùng cho cả toàn bộ lẫn từng gia đình)
function computeStats(events) {
  const bad = events.filter((e) => e.type === "bad_posture");
  const labelled = bad.filter((e) => e.label === "correct" || e.label === "false_alarm");
  const correct = labelled.filter((e) => e.label === "correct").length;
  const falseAlarm = labelled.filter((e) => e.label === "false_alarm").length;
  const buzzed = bad.filter((e) => (e.buzzCount || 0) >= 1);
  const selfCorrected = buzzed.filter((e) => e.selfCorrected).length;
  const sessions = events.filter((e) => e.type === "session_end");
  const sessionHours = sessions.reduce((sum, e) => sum + (e.durationSec || 0), 0) / 3600;

  // Độ trễ thông báo = notifiedAt − lúc đệm rung lần báo phụ huynh (buzz3At theo gói Basic; dữ liệu cũ: buzz2At).
  // Sự kiện thiếu cả hai trường này bị bỏ qua.
  const delays = bad
    .map((e) => {
      const notified = toDate(e.notifiedAt);
      const alertBuzz = toDate(e.buzz3At || e.buzz2At || e.secondBuzzAt);
      return notified && alertBuzz ? (notified - alertBuzz) / 1000 : null;
    })
    .filter((d) => d != null && d >= 0);

  return {
    labelled: labelled.length,
    correct,
    falseAlarm,
    buzzed: buzzed.length,
    selfCorrected,
    sessions: sessions.length,
    sessionHours,
    notifiedCount: bad.filter((e) => e.notifiedAt).length,
    delayMedian: median(delays),
    lateCount: delays.filter((d) => d > 10).length,
  };
}

export default function Overview() {
  const now = useNow(10000);
  const [range, setRange] = useState("7");
  const [search, setSearch] = useState("");
  const families = useFamilies();

  // Truy vấn "collection group": lấy sự kiện của TẤT CẢ đệm cùng lúc (pads/*/events)
  const events = useLiveQuery(() => {
    const base = collectionGroup(db, "events");
    if (range === "all") return query(base, orderBy("startedAt", "desc"));
    const from = new Date(Date.now() - Number(range) * 86400000);
    return query(base, where("startedAt", ">=", Timestamp.fromDate(from)), orderBy("startedAt", "desc"));
  }, [range]);

  const stats = useMemo(() => computeStats(events.data), [events.data]);

  // Mỗi phụ huynh = 1 dòng trong bảng gia đình
  const rows = useMemo(
    () =>
      families.users.map((u) => {
        const padIds = u.pads.map((p) => p.id);
        const own = events.data.filter((e) => padIds.includes(padIdOfEvent(e)));
        const s = computeStats(own);
        const ages = u.children.map(childAge).filter((a) => a != null);
        let status = { label: "Chưa ghép đệm", tone: "grey" };
        if (u.status === "locked") status = { label: "Đã khóa", tone: "grey" };
        else if (u.pads.length) {
          status = u.pads.some((p) => isPadOnline(p, now)) ? { label: "Đang thử", tone: "blue" } : { label: "Đệm offline", tone: "rust" };
        }
        return {
          id: u.id,
          code: familyCodeOf(u),
          ages: ages.length ? ages.join(", ") : "—",
          pads: padIds.length ? padIds.join(", ") : "—",
          sessions: s.sessions,
          selfCorrect: percent(s.selfCorrected, s.buzzed),
          falsePerHour: s.sessionHours > 0 ? formatNumber(s.falseAlarm / s.sessionHours) : "—",
          status,
        };
      }),
    [families.users, events.data, now]
  );

  const q = search.trim().toLowerCase();
  const shown = q ? rows.filter((r) => r.code.toLowerCase().includes(q) || r.pads.toLowerCase().includes(q)) : rows;

  function exportCsv() {
    downloadCsv(
      `smartpad-tong-quan-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Mã gia đình", "Tuổi trẻ", "Mã đệm", "Phiên", "Tự chỉnh", "Báo nhầm/giờ", "Trạng thái"],
      shown.map((r) => [r.code, r.ages, r.pads, r.sessions, r.selfCorrect, r.falsePerHour, r.status.label])
    );
  }

  const rangeLabel = RANGES.find((r) => r.value === range).label;
  const loading = events.loading || families.loading;

  return (
    <>
      <PageHeader
        title={`Tổng quan thử nghiệm · ${rangeLabel}`}
        subtitle={
          loading ? "Đang tải..." : `${families.users.length} gia đình · ${stats.sessions} phiên đã hoàn thành · ${events.data.length} sự kiện`
        }
      >
        <FilterSelect value={range} onChange={setRange} options={RANGES} className="filter-lg" />
        <button type="button" className="btn btn-primary" onClick={exportCsv} disabled={!shown.length}>
          Xuất CSV
        </button>
      </PageHeader>

      <ErrorBox error={events.error || families.error} />

      <div className="metric-grid">
        <Metric
          label="Nhận ra lượt dồn tải kéo dài"
          value={stats.labelled ? `${stats.correct} / ${stats.labelled}` : "—"}
          note={
            !stats.labelled
              ? "Chưa có sự kiện được gán nhãn"
              : stats.correct / stats.labelled >= 0.9
                ? "Đạt mục tiêu ≥ 90%"
                : "Chưa đạt: mục tiêu ≥ 90%"
          }
          noteTone={!stats.labelled ? undefined : stats.correct / stats.labelled >= 0.9 ? "good" : "bad"}
        />
        <Metric
          label="Báo nhầm khi nghiêng ngắn"
          value={stats.labelled ? `${stats.falseAlarm} / ${stats.labelled}` : "—"}
          note={
            !stats.labelled
              ? "Gán nhãn ở trang Nhật ký sự kiện"
              : stats.falseAlarm / stats.labelled <= 0.1
                ? "Đạt mục tiêu ≤ 10%"
                : "Chưa đạt: mục tiêu ≤ 10%"
          }
          noteTone={!stats.labelled ? undefined : stats.falseAlarm / stats.labelled <= 0.1 ? "good" : "bad"}
        />
        <Metric label="Trẻ tự chỉnh sau rung đầu" value={percent(stats.selfCorrected, stats.buzzed)} note={`trên ${stats.buzzed} lời nhắc hợp lệ`} />
        <Metric
          label="Độ trễ thông báo (trung vị)"
          value={stats.delayMedian == null ? "—" : `${formatNumber(stats.delayMedian)} giây`}
          note={
            stats.delayMedian == null
              ? `${stats.notifiedCount} thông báo · chưa đủ dữ liệu thời điểm rung báo phụ huynh`
              : `${stats.lateCount} thông báo đến trễ > 10 giây`
          }
        />
      </div>

      <div className="card card-pad">
        <div className="card-head">
          <span className="card-title">Gia đình thử nghiệm</span>
          <label className="search">
            Tìm
            <input type="text" placeholder="Mã gia đình, mã đệm" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>
        {loading ? (
          <Loading />
        ) : !shown.length ? (
          <Empty>{rows.length ? "Không có gia đình nào khớp từ khóa." : "Chưa có gia đình nào đăng ký tài khoản."}</Empty>
        ) : (
          <div className="table-scroll">
            <table className="table" style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th>Mã gia đình</th>
                  <th>Tuổi trẻ</th>
                  <th>Mã đệm</th>
                  <th>Phiên</th>
                  <th>Tự chỉnh</th>
                  <th>Báo nhầm/giờ</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id}>
                    <td className="strong">{r.code}</td>
                    <td>{r.ages}</td>
                    <td>{r.pads}</td>
                    <td>{r.sessions}</td>
                    <td>{r.selfCorrect}</td>
                    <td>{r.falsePerHour}</td>
                    <td>
                      <Badge tone={r.status.tone}>{r.status.label}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
