// Các mảnh giao diện nhỏ dùng lại ở nhiều trang quản trị

// Nhãn tròn (pill). tone: teal | blue | rust | grey | yellow
export function Badge({ tone = "grey", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

// Tiêu đề trang: chữ to + dòng phụ xám + nút bên phải
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div className="page-head-text">
        <h1>{title}</h1>
        {subtitle && <span className="page-sub">{subtitle}</span>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

// Ô số liệu: nhãn nhỏ, số to, ghi chú dưới (note có thể đổi màu bằng noteTone)
export function Metric({ label, value, note, noteTone, dark, small }) {
  return (
    <div className={`metric${dark ? " metric-dark" : ""}${small ? " metric-small" : ""}`}>
      <span className="metric-label">{label}</span>
      <span className="metric-value">{value}</span>
      {note && <span className={`metric-note${noteTone ? ` note-${noteTone}` : ""}`}>{note}</span>}
    </div>
  );
}

export function Loading({ text = "Đang tải dữ liệu..." }) {
  return (
    <div className="state-box">
      <span className="spinner" aria-hidden="true" />
      {text}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="state-box">{children}</div>;
}

// Hiện lỗi Firestore bằng tiếng Việt. Lỗi thiếu index có kèm link tạo index → biến thành link bấm được.
export function ErrorBox({ error }) {
  if (!error) return null;
  const msg = String(error.message || error);
  const link = msg.match(/https:\/\/console\.firebase\.google\.com\S+/);
  let text = "Không tải được dữ liệu: " + msg;
  if (error.code === "permission-denied") text = "Bạn không có quyền đọc dữ liệu này (kiểm tra doc admins/<uid> và luật bảo mật).";
  if (error.code === "failed-precondition" && link) text = "Firestore cần tạo chỉ mục (index) cho truy vấn này. Bấm link dưới để tạo, đợi vài phút rồi tải lại trang.";
  return (
    <div className="error-box">
      {text}
      {link && (
        <a href={link[0]} target="_blank" rel="noreferrer">
          Tạo index trong Firebase Console
        </a>
      )}
    </div>
  );
}

// Ô chọn trông giống nút "Đệm: Tất cả ▾" trong thiết kế (select thật, mũi tên ▾ do CSS vẽ)
export function FilterSelect({ label, value, onChange, options, className = "" }) {
  return (
    <label className={`filter-select ${className}`}>
      {label && <span>{label}:</span>}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

// Biểu tượng SmartPad (đệm có 4 cảm biến) – chép từ thiết kế Login
export function LogoMark({ size = 64 }) {
  return (
    <svg role="img" aria-label="Biểu tượng SmartPad: đệm có bốn cảm biến" width={size} height={size} viewBox="0 0 64 64">
      <rect x="4" y="4" width="56" height="56" rx="18" fill="#B5523B" />
      <circle cx="19" cy="19" r="5" fill="#FFF8F3" />
      <circle cx="45" cy="19" r="5" fill="#FFF8F3" />
      <circle cx="19" cy="45" r="5" fill="#FFF8F3" />
      <circle cx="45" cy="45" r="5" fill="#FFF8F3" />
      <circle cx="32" cy="32" r="4" fill="#1F3A44" />
    </svg>
  );
}
