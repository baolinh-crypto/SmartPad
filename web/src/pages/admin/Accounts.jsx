import { Fragment, useState } from "react";
import { collection, doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase.js";
import { useAdmin } from "../../auth.jsx";
import { useFamilies, useLiveQuery, useNow } from "../../hooks.js";
import { Badge, Empty, ErrorBox, FilterSelect, Loading, PageHeader } from "../../components/ui.jsx";
import { childAge, familyCodeOf, formatDateTime, lastLoginLabel, PLAN_LABELS, PLAN_TONES, USER_STATUS } from "../../utils.js";

const PLAN_FILTER = [
  { value: "all", label: "Tất cả" },
  { value: "basic", label: "Basic" },
  { value: "premium_trial", label: "Premium (thử)" },
];
const STATUS_FILTER = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Hoạt động" },
  { value: "pending", label: "Chờ xác thực" },
  { value: "locked", label: "Đã khóa" },
];

// Trạng thái mặc định khi doc chưa có trường status
const statusOf = (u) => u.status || "active";

export default function Accounts() {
  const { isAdmin } = useAdmin();
  const now = useNow(30000);
  const families = useFamilies();
  const admins = useLiveQuery(() => collection(db, "admins"), []);

  const [tab, setTab] = useState("parents");
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState("all");
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState(null); // dòng đang mở "Chi tiết"
  const [showAddNote, setShowAddNote] = useState(false);
  const [message, setMessage] = useState("");

  // Lọc theo ô tìm kiếm + gói + trạng thái
  const q = search.trim().toLowerCase();
  const users = families.users.filter((u) => {
    const text = [u.parentName, u.email, u.phone, u.familyCode].filter(Boolean).join(" ").toLowerCase();
    if (q && !text.includes(q)) return false;
    if (plan !== "all" && (u.plan || "basic") !== plan) return false;
    if (status !== "all" && statusOf(u) !== status) return false;
    return true;
  });

  // Chỉ admin mới gọi được (luật bảo mật cũng chặn member)
  async function update(uid, data, okText) {
    setMessage("");
    try {
      await updateDoc(doc(db, "users", uid), data);
      setMessage(okText);
    } catch (err) {
      setMessage("Không lưu được: " + (err.code === "permission-denied" ? "bạn không có quyền sửa." : err.message));
    }
  }

  function toggleLock(u) {
    const locking = statusOf(u) !== "locked";
    const name = u.parentName || u.email;
    if (!window.confirm(locking ? `Khóa tài khoản ${name}?` : `Mở khóa tài khoản ${name}?`)) return;
    update(u.id, { status: locking ? "locked" : "active" }, locking ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
  }

  return (
    <>
      <PageHeader
        title="Quản lý tài khoản"
        subtitle={families.loading ? "Đang tải..." : `${families.users.length} tài khoản phụ huynh · ${admins.data.length} thành viên nhóm`}
      >
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={() => setShowAddNote(!showAddNote)}>
            + Thêm tài khoản
          </button>
        )}
      </PageHeader>

      {showAddNote && (
        <div className="note-box">
          <strong>Thêm tài khoản phụ huynh:</strong> phụ huynh tự đăng ký trong app SmartPad (trình duyệt không tạo được tài khoản đăng nhập
          cho người khác). <strong>Thêm thành viên nhóm:</strong> người đó tạo tài khoản, sau đó vào Firebase Console › Firestore tạo doc{" "}
          <code>admins/&lt;uid&gt;</code> với <code>{`{ role: "admin" }`}</code> hoặc <code>{`{ role: "member" }`}</code> (uid xem ở tab
          Authentication).
          <button type="button" className="link-btn" onClick={() => setShowAddNote(false)}>
            Đóng
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs">
          <button type="button" className={tab === "parents" ? "tab active" : "tab"} onClick={() => setTab("parents")}>
            Phụ huynh ({families.users.length})
          </button>
          <button type="button" className={tab === "team" ? "tab active" : "tab"} onClick={() => setTab("team")}>
            Nhóm dự án ({admins.data.length})
          </button>
          <button type="button" className="tab tab-disabled" disabled>
            Trường / trung tâm · sắp có
          </button>
        </div>
        {tab === "parents" && (
          <div className="toolbar-right">
            <label className="search">
              Tìm
              <input type="text" placeholder="Tên, email, SĐT" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <FilterSelect label="Gói" value={plan} onChange={setPlan} options={PLAN_FILTER} />
            <FilterSelect label="Trạng thái" value={status} onChange={setStatus} options={STATUS_FILTER} />
          </div>
        )}
      </div>

      {message && <div className="note-box note-small">{message}</div>}
      <ErrorBox error={families.error || admins.error} />

      {tab === "parents" ? (
        <div className="card card-table">
          {families.loading ? (
            <Loading />
          ) : !users.length ? (
            <Empty>{families.users.length ? "Không có tài khoản nào khớp bộ lọc." : "Chưa có tài khoản phụ huynh nào."}</Empty>
          ) : (
            <table className="table" style={{ minWidth: 840 }}>
              <thead>
                <tr>
                  <th>Phụ huynh</th>
                  <th>Con</th>
                  <th>Đệm</th>
                  <th>Gói</th>
                  <th>Đăng nhập gần nhất</th>
                  <th>Trạng thái</th>
                  <th className="right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const st = USER_STATUS[statusOf(u)] || USER_STATUS.active;
                  const planKey = u.plan || "basic";
                  const kids = u.children.map((c) => {
                    const age = childAge(c);
                    return age != null ? `${c.name}, ${age} tuổi` : c.name;
                  });
                  const open = openId === u.id;
                  return (
                    <Fragment key={u.id}>
                      <tr>
                        <td>
                          <div className="two-line">
                            <span className="strong">{u.parentName || "Chưa đặt tên"}</span>
                            <span className="small-muted">{u.email || u.phone || u.id}</span>
                          </div>
                        </td>
                        <td>{kids.length ? kids.join(" · ") : "Chưa tạo hồ sơ"}</td>
                        <td className={u.pads.length ? "" : "muted2"}>{u.pads.length ? u.pads.map((p) => p.id).join(", ") : "Chưa ghép"}</td>
                        <td>
                          <Badge tone={PLAN_TONES[planKey] || "grey"}>{PLAN_LABELS[planKey] || planKey}</Badge>
                        </td>
                        <td className="body-color">{lastLoginLabel(u.lastLoginAt, now)}</td>
                        <td>
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </td>
                        <td className="right">
                          {isAdmin && statusOf(u) === "locked" ? (
                            <button type="button" className="link-btn" onClick={() => toggleLock(u)}>
                              Mở khóa
                            </button>
                          ) : (
                            <button type="button" className="link-btn" onClick={() => setOpenId(open ? null : u.id)}>
                              {open ? "Thu gọn" : "Chi tiết"}
                            </button>
                          )}
                        </td>
                      </tr>
                      {open && (
                        <tr className="detail-row">
                          <td colSpan={7}>
                            <div className="detail-grid">
                              <span>
                                <b>Mã gia đình:</b> {familyCodeOf(u)}
                              </span>
                              <span>
                                <b>SĐT:</b> {u.phone || "—"}
                              </span>
                              <span>
                                <b>Ngày tạo:</b> {formatDateTime(u.createdAt)}
                              </span>
                              <span>
                                <b>UID:</b> <code>{u.id}</code>
                              </span>
                            </div>
                            {isAdmin ? (
                              <div className="detail-actions">
                                <label className="inline-field">
                                  Gói
                                  <select
                                    value={planKey}
                                    onChange={(e) => update(u.id, { plan: e.target.value }, "Đã đổi gói.")}
                                  >
                                    <option value="basic">Basic</option>
                                    <option value="premium_trial">Premium (thử)</option>
                                  </select>
                                </label>
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleLock(u)}>
                                  {statusOf(u) === "locked" ? "Mở khóa tài khoản" : "Khóa tài khoản"}
                                </button>
                                {statusOf(u) === "pending" && (
                                  <button type="button" className="btn btn-outline btn-sm" onClick={() => update(u.id, { status: "active" }, "Đã xác thực tài khoản.")}>
                                    Đánh dấu đã xác thực
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="small-muted">Thành viên nhóm chỉ được xem, không sửa tài khoản.</span>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="card card-table">
          {admins.loading ? (
            <Loading />
          ) : !admins.data.length ? (
            <Empty>Chưa có thành viên nhóm nào.</Empty>
          ) : (
            <table className="table" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>Thành viên</th>
                  <th>Vai trò</th>
                  <th>UID</th>
                </tr>
              </thead>
              <tbody>
                {admins.data.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="two-line">
                        <span className="strong">{a.name || "Chưa đặt tên"}</span>
                        <span className="small-muted">{a.email || "—"}</span>
                      </div>
                    </td>
                    <td>
                      <Badge tone={a.role === "admin" ? "rust" : "blue"}>{a.role === "admin" ? "Quản trị viên" : "Thành viên nhóm"}</Badge>
                    </td>
                    <td>
                      <code className="small-muted">{a.id}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="info-grid">
        <div className="info-card">
          <span className="info-title">Quản trị viên</span>
          <span className="info-text">Thêm, khóa, xóa tài khoản; đặt lại mật khẩu; đổi gói; gỡ hoặc gán lại đệm; phân quyền thành viên.</span>
        </div>
        <div className="info-card">
          <span className="info-title">Thành viên nhóm</span>
          <span className="info-text">Xem tài khoản và dữ liệu thử nghiệm đã ẩn danh, xuất báo cáo. Không xem được mật khẩu hay sửa tài khoản.</span>
        </div>
        <div className="info-card info-dashed">
          <span className="info-title">Trường / trung tâm · phase sau</span>
          <span className="info-text">Quản lý nhiều đệm trong một lớp, mời phụ huynh liên kết với con (mô hình B2B2C).</span>
        </div>
      </div>
    </>
  );
}
