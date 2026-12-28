import { useEffect, useRef, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase.js";
import "./landing.css";

// Trang giới thiệu + đặt trước – giao diện v3. Ảnh, font, logo ở web/public/v3
const A = (name) => `/v3/${name}`;

// Giá chính thức (chốt 27/12): đệm 899.000đ, Premium 30.000đ/tháng, vỏ đệm 89.000đ. Ra mắt dự kiến tháng 8/2027
const PAD_PRICE = "899.000đ";
const SKIN_PRICE = "89.000đ";

// Phụ kiện bán kèm: đúng 2 món
const ACCESSORIES = [
  { icon: "skin", title: "Vỏ đệm thay thế", text: "5 mẫu, mua thêm để đổi hoặc thay khi giặt", price: SKIN_PRICE },
  { icon: "battery", title: "Bộ pin và sạc SmartPad", text: "Pin dành riêng cho đệm, kèm mạch sạc đi cùng", price: "149.000đ" },
];

// Suất đặt trước lô đầu tiên
const SLOTS_TOTAL = 500; // tổng số suất lô đầu, đã chốt
const SLOTS_BOOKED = null; // số suất đã đặt thật, lấy từ trang quản trị

// Thông tin liên hệ của nhóm (dùng chung cho chân trang và form đặt trước)
const CONTACT = {
  phone: "039 803 4484",
  tel: "tel:+84398034484",
  email: "smartpadvietnam@gmail.com",
  fanpage: "https://www.facebook.com/profile.php?id=61597859262217",
};

// Chỉ có đúng 2 gói Early Bird. "Dùng thử miễn phí" là khối riêng, không phải gói thứ 3
const PLANS = [
  {
    id: "free", // giá trị lưu vào preorders.package
    label: "Gói 1",
    name: "Đăng ký nhận ưu đãi miễn phí",
    perks: ["Giảm 5% giá đệm"],
    price: "855.000đ",
    button: "Đăng ký nhận ưu đãi",
  },
  {
    id: "deposit100k",
    label: "Gói 2",
    name: "Đặt cọc 100.000đ",
    perks: ["Giảm 12% giá đệm", "Tặng 3 tháng Premium (trị giá 90.000đ)", "Tặng 1 vỏ đệm ngẫu nhiên"],
    price: "792.000đ",
    note: "Cọc 100.000đ trừ vào giá, khi nhận hàng trả thêm 692.000đ",
    button: "Đặt cọc 100.000đ",
    best: true,
  },
];
const DEFAULT_PLAN = "deposit100k";

// 5 mẫu vỏ đệm (ảnh nền trong suốt 950×713)
const PADS = [
  { id: "dino", name: "Khủng long dũng cảm" },
  { id: "vu-tru", name: "Khám phá vũ trụ" },
  { id: "tho", name: "Thỏ ngọt ngào" },
  { id: "ky-lan", name: "Kỳ lân mơ mộng" },
  { id: "the-thao", name: "Thể thao năng động" },
];

// Các bước của phần "thử tình huống nhắc" (chuyển từ main.js)
const DEMO_STATES = [
  ["Lần nhắc đầu tiên", "Con vừa cảm nhận một nhịp rung. Ứng dụng chưa gửi thông báo cho bố mẹ."],
  ["Lần nhắc thứ hai", "Đệm rung thêm một lần để con có cơ hội tự chỉnh. Bố mẹ chưa nhận thông báo."],
  ["Lần nhắc thứ ba", "Đệm vừa rung lần thứ ba. Nếu con vẫn chưa điều chỉnh, ứng dụng sẽ báo cho bố mẹ."],
  ["Ứng dụng báo bố mẹ", "Con vẫn ngồi lệch sau ba lần nhắc. Bố mẹ nhận được thông báo để cùng con kiểm tra lại chỗ ngồi."],
  ["Con đã tự chỉnh tư thế", "Đệm dừng nhắc. Con tiếp tục học và bố mẹ không cần nhận thông báo."],
];

const BASIC_FEATURES = ["Rung nhắc khi bé ngồi lệch", "Báo bố mẹ sau 3 lần nhắc mà bé chưa chỉnh", "Thời gian học mỗi ngày", "Nhắc nghỉ sau 45 phút học liên tục"];
const PREMIUM_FEATURES = ["Mọi tính năng của bản Basic", "Trợ lý hỗ trợ sức khỏe tư thế bằng AI", "Thời khóa biểu", "Quản lý nhiều bé trên một tài khoản"];

const FAQ = [
  ["Đệm nhận biết tư thế bằng cách nào?", "SmartPad đo cách trọng lượng phân bố trên bề mặt đệm. Thiết bị không ghi âm. Đệm hỗ trợ nhắc thói quen ngồi và không dùng để chẩn đoán."],
  ["Ứng dụng cho bố mẹ biết những gì?", "Bố mẹ xem thời lượng ngồi học từng ngày và nhận thông báo nếu con vẫn ngồi lệch sau ba lần nhắc. Gói Premium có thêm phân tích thói quen bằng AI và gợi ý theo tuần."],
  ["Con nhận sao và huy hiệu như thế nào?", "Khi ngồi đúng, con tích lũy sao trong ứng dụng. Khi đủ sao, con mở được huy hiệu mới."],
  ["Có thể giặt cả đệm không?", "Chỉ tháo phần vỏ vải để giặt. Bên trong có cảm biến và bộ xử lý. Hãy xem hướng dẫn đi kèm sản phẩm trước khi vệ sinh."],
  ["Có thể mua phụ kiện riêng không?", "Vỏ thay thế có giá 89.000đ. Bộ pin kèm sạc SmartPad có giá 149.000đ. Liên hệ đội ngũ SmartPad để kiểm tra tình trạng hàng."],
];

// Icon nét đơn giản, dùng màu chữ hiện tại (currentColor)
const ICONS = {
  arrow: <path d="M3 12h17m-7-7 7 7-7 7" />,
  vibrate: (
    <>
      <rect x="7.5" y="4.5" width="9" height="15" rx="3.5" />
      <path d="M3.8 8q-2.6 4 0 8m16.4-8q2.6 4 0 8m-10.2-3q2 2.6 4 0" />
    </>
  ),
  bell: <path d="M4 18q2.5-3 2.5-8.2a5.5 5.5 0 0 1 11 0q0 5.2 2.5 8.2ZM10 20.5q2 2.6 4 0M12 2.5v1.5" />,
  clock: <path d="M12 7.5v5.2l3.6 2.2M3 5l3.8-3m10.4 0L21 5M12 21.5a8.8 8.8 0 1 0 0-17.6 8.8 8.8 0 0 0 0 17.6Z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  messenger: (
    <>
      <path d="M12 3C7 3 3 6.7 3 11.3c0 2.5 1.2 4.7 3.1 6.2V21l3-1.7c.9.3 1.9.4 2.9.4 5 0 9-3.7 9-8.4S17 3 12 3z" />
      <path d="m7.5 13.5 3-3 2.5 2 3.5-3" />
    </>
  ),
  skin: <path d="M4 9.5q0-4 4-4.5 4 1.6 8 0 4 .5 4 4.5v5q0 4-4 4.5-4-1.6-8 0-4-.5-4-4.5Z" />,
  battery: (
    <>
      <rect x="6.5" y="4.5" width="11" height="17" rx="2.5" />
      <path d="M10 2.5h4M12.8 8.5 10 13h4l-2.8 4.5" />
    </>
  ),
  gift: (
    <>
      <rect x="3.5" y="9" width="17" height="11.5" rx="2" />
      <path d="M2.5 9h19M12 9v11.5M12 9q-5-6-6.5-3T12 9q5-6 6.5-3T12 9" />
    </>
  ),
};
function Icon({ name, size = 22 }) {
  return (
    <svg className="v3-svg" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^(\+?84|0)\d{8,10}$/;

// Kiểm tra 4 ô bắt buộc, trả về lỗi của từng ô (ô nào hợp lệ thì không có trong kết quả)
function validatePreorder(form) {
  const errors = {};
  const name = form.name.trim();
  const phone = form.phone.trim().replace(/[\s.-]/g, "");
  const email = form.email.trim();
  if (!name) errors.name = "Vui lòng nhập họ và tên.";
  else if (name.length > 99) errors.name = "Họ và tên tối đa 99 ký tự.";
  if (!phone) errors.phone = "Vui lòng nhập số điện thoại.";
  else if (!PHONE.test(phone)) errors.phone = "Số điện thoại chưa hợp lệ (ví dụ 0912 345 678).";
  if (!email) errors.email = "Vui lòng nhập email.";
  else if (!EMAIL.test(email) || email.length > 99) errors.email = "Email chưa hợp lệ (ví dụ ten@gmail.com).";
  if (!form.hasChild) errors.hasChild = "Vui lòng chọn Có hoặc Không.";
  return { errors, clean: { name, phone, email } };
}

// Form đặt trước: lưu thẳng vào Firestore "preorders" (luật bảo mật chỉ cho tạo mới đúng 7 trường,
// trang công khai không đọc lại được; admin xem ở trang quản trị → Đặt trước).
function PreorderForm({ planId }) {
  const plan = PLANS.find((p) => p.id === planId) || PLANS[1];
  const empty = { name: "", phone: "", email: "", hasChild: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [done, setDone] = useState(null); // gói vừa đặt thành công → hiện lời cảm ơn thay cho form

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    if (errors[key]) setErrors({ ...errors, [key]: undefined }); // gõ lại thì ẩn lỗi của ô đó
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (sending) return; // chặn bấm 2 lần
    const { errors: found, clean } = validatePreorder(form);
    setErrors(found);
    setSendError("");
    if (Object.keys(found).length) return;

    setSending(true);
    try {
      await addDoc(collection(db, "preorders"), {
        name: clean.name,
        phone: clean.phone,
        email: clean.email,
        hasChild5to17: form.hasChild === "Có",
        package: plan.id,
        status: "new",
        createdAt: serverTimestamp(),
      });
      setDone(plan);
      setForm(empty);
    } catch (err) {
      console.error(err);
      setSendError("Gửi không thành công. Vui lòng kiểm tra mạng và thử lại.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="v3-form v3-done" role="status">
        <span className="v3-done-icon">
          <Icon name="check" size={34} />
        </span>
        <h3>Đặt trước thành công!</h3>
        <p>
          Cảm ơn bạn đã đặt trước SmartPad! Nhóm sẽ gọi điện xác nhận
          {done.id === "deposit100k" ? " và hướng dẫn đặt cọc 100.000đ" : ""}.
        </p>
        <div className="v3-summary">
          <span>
            Gói đã chọn: <b>{done.label} · {done.name}</b>
          </span>
          <span>
            Giá còn <b>{done.price}</b> <s>{PAD_PRICE}</s>
          </span>
        </div>
        <button type="button" className="v3-btn v3-btn-line v3-btn-full" onClick={() => setDone(null)}>
          Đặt cho gia đình khác
        </button>
      </div>
    );
  }

  const field = (key) => (errors[key] ? "v3-field v3-field-bad" : "v3-field");
  const err = (key) => errors[key] && <span className="v3-field-err" id={`err-${key}`}>{errors[key]}</span>;

  return (
    <form className="v3-form" onSubmit={handleSubmit} noValidate>
      <h3>Form đặt trước</h3>
      <label className={field("name")}>
        Họ và tên *
        <input type="text" value={form.name} onChange={set("name")} autoComplete="name" maxLength={99} placeholder="Nguyễn Văn A" aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} />
        {err("name")}
      </label>
      <div className="v3-form-grid">
        <label className={field("phone")}>
          Số điện thoại *
          <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" maxLength={15} placeholder="09xx xxx xxx" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "err-phone" : undefined} />
          {err("phone")}
        </label>
        <label className={field("email")}>
          Email *
          <input type="email" value={form.email} onChange={set("email")} autoComplete="email" maxLength={99} placeholder="ten@gmail.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? "err-email" : undefined} />
          {err("email")}
        </label>
      </div>
      <fieldset className={`${field("hasChild")} v3-fieldset`} aria-describedby={errors.hasChild ? "err-hasChild" : undefined}>
        <legend>Bạn có con trong độ tuổi 5–17 không? *</legend>
        <div className="v3-choices">
          {["Có", "Không"].map((v) => (
            <label key={v} className={form.hasChild === v ? "v3-choice v3-choice-on" : "v3-choice"}>
              <input type="radio" name="hasChild" value={v} checked={form.hasChild === v} onChange={set("hasChild")} />
              {v}
            </label>
          ))}
        </div>
        {err("hasChild")}
      </fieldset>
      <div className="v3-summary">
        <span>
          Gói đang chọn: <b>{plan.label} · {plan.name}</b>
        </span>
        <span>
          Giá còn <b>{plan.price}</b> <s>{PAD_PRICE}</s>
        </span>
      </div>
      {sendError && (
        <div className="v3-msg-err" role="alert">
          {sendError}
        </div>
      )}
      <button type="submit" className="v3-btn v3-btn-orange v3-btn-full" disabled={sending}>
        {sending ? "Đang gửi…" : plan.button}
      </button>
      <p className="v3-help">
        Cần hỗ trợ? Gọi <a href={CONTACT.tel}>{CONTACT.phone}</a> hoặc nhắn{" "}
        <a href={CONTACT.fanpage} target="_blank" rel="noopener noreferrer">
          fanpage SmartPad
        </a>
      </p>
    </form>
  );
}

// Kiểm tra 6 ô của form đăng ký dùng thử
function validateTrial(form) {
  const errors = {};
  const parentName = form.parentName.trim();
  const phone = form.phone.trim().replace(/[\s.-]/g, "");
  const email = form.email.trim();
  const address = form.address.trim();
  const age = Number(form.childAge);
  const weight = Number(String(form.childWeightKg).replace(",", "."));
  if (!parentName) errors.parentName = "Vui lòng nhập họ và tên.";
  else if (parentName.length > 99) errors.parentName = "Họ và tên tối đa 99 ký tự.";
  if (!phone) errors.phone = "Vui lòng nhập số điện thoại.";
  else if (!PHONE.test(phone)) errors.phone = "Số điện thoại chưa hợp lệ (ví dụ 0912 345 678).";
  if (!email) errors.email = "Vui lòng nhập email.";
  else if (!EMAIL.test(email) || email.length > 99) errors.email = "Email chưa hợp lệ (ví dụ ten@gmail.com).";
  if (!address) errors.address = "Vui lòng nhập địa chỉ sinh sống.";
  else if (address.length < 5) errors.address = "Địa chỉ quá ngắn.";
  else if (address.length > 299) errors.address = "Địa chỉ tối đa 299 ký tự.";
  if (form.childAge === "") errors.childAge = "Vui lòng nhập độ tuổi của trẻ.";
  else if (!Number.isInteger(age) || age < 5 || age > 17) errors.childAge = "Chương trình chỉ nhận trẻ từ 5 đến 17 tuổi.";
  if (form.childWeightKg === "") errors.childWeightKg = "Vui lòng nhập cân nặng của trẻ.";
  else if (!Number.isFinite(weight) || weight < 10 || weight > 150) errors.childWeightKg = "Cân nặng chưa hợp lệ (từ 10 đến 150 kg).";
  return { errors, clean: { parentName, phone, email, address, childAge: age, childWeightKg: Math.round(weight * 10) / 10 } };
}

// Cửa sổ nổi "Đăng ký trải nghiệm SmartPad": lưu vào Firestore "trialSignups".
// Đăng ký riêng, KHÔNG phải gói thứ 3 của phần đặt trước.
function TrialModal({ onClose }) {
  const empty = { parentName: "", phone: "", email: "", address: "", childAge: "", childWeightKg: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [done, setDone] = useState(false);
  const firstInput = useRef(null);

  // Mở cửa sổ: khóa cuộn trang phía sau, đưa con trỏ vào ô đầu, phím Esc để đóng
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstInput.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (sending) return;
    const { errors: found, clean } = validateTrial(form);
    setErrors(found);
    setSendError("");
    if (Object.keys(found).length) return;
    setSending(true);
    try {
      await addDoc(collection(db, "trialSignups"), { ...clean, status: "new", createdAt: serverTimestamp() });
      setDone(true);
      setForm(empty);
    } catch (err) {
      console.error(err);
      setSendError("Gửi không thành công. Vui lòng kiểm tra mạng và thử lại.");
    } finally {
      setSending(false);
    }
  }

  const field = (key) => (errors[key] ? "v3-field v3-field-bad" : "v3-field");
  const err = (key) => errors[key] && <span className="v3-field-err" id={`terr-${key}`}>{errors[key]}</span>;
  const aria = (key) => ({ "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `terr-${key}` : undefined });

  return (
    <div className="v3-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="v3-form v3-modal" role="dialog" aria-modal="true" aria-labelledby="trial-title">
        <button type="button" className="v3-modal-x" onClick={onClose} aria-label="Đóng">
          <Icon name="close" />
        </button>
        <h3 id="trial-title">Đăng ký trải nghiệm SmartPad</h3>
        {done ? (
          <div className="v3-done" role="status">
            <span className="v3-done-icon">
              <Icon name="gift" size={34} />
            </span>
            <p>Cảm ơn bạn! SmartPad sẽ chọn ngẫu nhiên 30 gia đình và liên hệ nếu bạn được chọn.</p>
            <button type="button" className="v3-btn v3-btn-line v3-btn-full" onClick={onClose}>
              Đóng
            </button>
          </div>
        ) : (
          <form className="v3-form-body" onSubmit={handleSubmit} noValidate>
            <label className={field("parentName")}>
              Họ và tên cha mẹ/người giám hộ *
              <input ref={firstInput} type="text" value={form.parentName} onChange={set("parentName")} autoComplete="name" maxLength={99} placeholder="Nguyễn Văn A" {...aria("parentName")} />
              {err("parentName")}
            </label>
            <div className="v3-form-grid">
              <label className={field("phone")}>
                Số điện thoại *
                <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" maxLength={15} placeholder="09xx xxx xxx" {...aria("phone")} />
                {err("phone")}
              </label>
              <label className={field("email")}>
                Email *
                <input type="email" value={form.email} onChange={set("email")} autoComplete="email" maxLength={99} placeholder="ten@gmail.com" {...aria("email")} />
                {err("email")}
              </label>
            </div>
            <label className={field("address")}>
              Địa chỉ sinh sống *
              <textarea rows={3} value={form.address} onChange={set("address")} autoComplete="street-address" maxLength={299} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố" {...aria("address")} />
              {err("address")}
            </label>
            <div className="v3-form-grid">
              <label className={field("childAge")}>
                Độ tuổi của trẻ *
                <input type="number" min="5" max="17" step="1" inputMode="numeric" value={form.childAge} onChange={set("childAge")} placeholder="5–17" {...aria("childAge")} />
                {err("childAge")}
              </label>
              <label className={field("childWeightKg")}>
                Cân nặng của trẻ (kg) *
                <input type="number" min="10" max="150" step="0.1" inputMode="decimal" value={form.childWeightKg} onChange={set("childWeightKg")} placeholder="25" {...aria("childWeightKg")} />
                {err("childWeightKg")}
              </label>
            </div>
            <small>Thông tin chỉ dùng để chọn gia đình tham gia trải nghiệm, không chia sẻ cho bên thứ ba.</small>
            {sendError && (
              <div className="v3-msg-err" role="alert">
                {sendError}
              </div>
            )}
            <button type="submit" className="v3-btn v3-btn-orange v3-btn-full" disabled={sending}>
              {sending ? "Đang gửi…" : "Gửi đăng ký"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// Thẻ số suất lô đầu. SLOTS_BOOKED = null (chưa có số thật) thì ẩn thanh, chỉ ghi tổng số suất
function Slots() {
  const known = typeof SLOTS_BOOKED === "number";
  const booked = known ? Math.max(0, SLOTS_BOOKED) : 0;
  const left = Math.max(0, SLOTS_TOTAL - booked);
  const pct = Math.min(100, (booked / SLOTS_TOTAL) * 100);
  const fmt = (n) => n.toLocaleString("vi-VN");
  return (
    <div className={known ? "v3-slots" : "v3-slots v3-slots-inline"}>
      {known ? (
        <>
          <div className="v3-slots-row">
            <span>
              Đã đặt {fmt(booked)} / {fmt(SLOTS_TOTAL)} suất
            </span>
            <span className="v3-slots-left">Còn {fmt(left)} suất</span>
          </div>
          <div className="v3-slots-bar" role="progressbar" aria-label="Số suất đã đặt" aria-valuenow={booked} aria-valuemin={0} aria-valuemax={SLOTS_TOTAL}>
            <div style={{ width: `${pct}%` }} />
          </div>
        </>
      ) : (
        <div className="v3-slots-row">
          <span>Lô đầu tiên: {fmt(SLOTS_TOTAL)} suất</span>
        </div>
      )}
      <span className="v3-chip">Ra mắt dự kiến tháng 8/2027</span>
    </div>
  );
}

export default function Landing() {
  const [planId, setPlanId] = useState(DEFAULT_PLAN);
  const [trialOpen, setTrialOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [padId, setPadId] = useState("dino");
  const [step, setStep] = useState(0);
  const [padAnim, setPadAnim] = useState(0); // đổi số này để chạy lại hiệu ứng khi chọn mẫu
  const menuBtn = useRef(null);
  const navRef = useRef(null);
  const straightBtn = useRef(null);

  // Mở thẳng link có # (vd /#thu): trình duyệt tìm id trước khi React vẽ xong nên không tự nhảy.
  // Nhảy tới mục ngay khi trang hiện ra, rồi căn lại 1 lần khi ảnh + font tải xong (trừ khi người dùng đã tự cuộn).
  useEffect(() => {
    let id = "";
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return; // # viết sai định dạng: bỏ qua
    }
    const target = id && document.getElementById(id);
    if (!target) return;

    const jump = () => target.scrollIntoView({ behavior: "instant", block: "start" });
    jump();

    let userMoved = false;
    let done = false;
    const markMoved = () => (userMoved = true);
    const events = ["wheel", "touchstart", "keydown", "mousedown"];
    events.forEach((e) => window.addEventListener(e, markMoved, { passive: true }));
    const cleanup = () => {
      done = true;
      events.forEach((e) => window.removeEventListener(e, markMoved));
    };

    const pageLoaded = document.readyState === "complete" ? Promise.resolve() : new Promise((r) => window.addEventListener("load", r, { once: true }));
    Promise.all([pageLoaded, document.fonts ? document.fonts.ready : null]).then(() => {
      if (done) return;
      if (!userMoved) jump();
      cleanup();
    });
    return cleanup;
  }, []);

  // Menu điện thoại: bấm ra ngoài hoặc phím Esc thì đóng
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => {
      if (!navRef.current?.contains(e.target) && !menuBtn.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtn.current?.focus();
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Thử tình huống: bước 3 (báo bố mẹ) thì đưa con trỏ vào nút "Thử lại"
  useEffect(() => {
    if (step === 3) straightBtn.current?.focus({ preventScroll: true });
  }, [step]);

  const pad = PADS.find((p) => p.id === padId);
  const choosePad = (id) => {
    setPadId(id);
    setPadAnim((n) => n + 1);
  };

  return (
    <div className="v3" id="top">
      <header className="v3-header">
        <div className="v3-wrap v3-row">
          <a href="#top" className="v3-logo-link">
            <img className="v3-logo" src={A("smartpad.svg")} alt="SmartPad" width="190" height="40" />
          </a>
          <nav id="v3-nav" ref={navRef} className={menuOpen ? "v3-nav v3-nav-open" : "v3-nav"} aria-label="Trang" onClick={(e) => e.target.closest("a") && setMenuOpen(false)}>
            <a href="#tn">Cách hoạt động</a>
            <a href="#ve">Mẫu đệm</a>
            <a href="#sp">Giá và ưu đãi</a>
            <a href="#faq">Hỏi đáp</a>
          </nav>
          <a href="#thu" className="v3-btn v3-btn-green v3-btn-head">
            Đặt trước <Icon name="arrow" />
          </a>
          <button ref={menuBtn} type="button" className="v3-menu" aria-expanded={menuOpen} aria-controls="v3-nav" aria-label="Menu" onClick={() => setMenuOpen((o) => !o)}>
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
      </header>

      <main>
        {/* ĐẦU TRANG */}
        <section className="v3-hero">
          <img className="v3-hero-img" src={A("cover.webp")} alt="Đệm SmartPad khủng long xanh đặt trên ghế gỗ" width="1920" height="819" fetchPriority="high" />
          <div className="v3-wrap">
            <div className="v3-hero-text">
              <h1>
                Nhắc nhẹ,
                <br />
                <em>
                  con tự ngồi đúng<span>.</span>
                </em>
              </h1>
              <p>Khi con ngồi lệch hoặc chồm về trước vài giây, đệm SmartPad rung nhẹ để con tự điều chỉnh. Bố mẹ có thể theo dõi giờ học trên điện thoại.</p>
              <div className="v3-actions">
                <a className="v3-btn v3-btn-orange" href="#ve">
                  Chọn mẫu cho con <Icon name="arrow" />
                </a>
                <a className="v3-link" href="#tn">
                  Thử cách đệm nhắc
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 3 LỢI ÍCH */}
        <div className="v3-wrap v3-benefits">
          <div>
            <i className="v3-ic v3-ic-green">
              <Icon name="vibrate" size={32} />
            </i>
            <div>
              <b>Nhắc bằng rung nhẹ</b>
              <p>Con tự chỉnh ngay trên ghế.</p>
            </div>
          </div>
          <div>
            <i className="v3-ic v3-ic-violet">
              <Icon name="bell" size={32} />
            </i>
            <div>
              <b>Sau 3 lần nhắc</b>
              <p>Nếu con vẫn lệch, ứng dụng báo bố mẹ.</p>
            </div>
          </div>
          <div>
            <i className="v3-ic v3-ic-orange">
              <Icon name="clock" size={32} />
            </i>
            <div>
              <b>Sau 45 phút học</b>
              <p>Đệm nhắc con đứng dậy nghỉ.</p>
            </div>
          </div>
        </div>

        {/* THỬ TÌNH HUỐNG NHẮC */}
        <section id="tn" className="v3-wrap v3-split v3-space">
          <img className="v3-life" src={A("study.webp")} alt="Bé ngồi học trên SmartPad" width="950" height="950" loading="lazy" />
          <div>
            <h2>
              Khi con mải viết
              <br />
              <em>và nghiêng sang bên…</em>
            </h2>
            <p>Cảm biến trong đệm nhận biết lực dồn sang một bên. SmartPad rung nhẹ ngay tại chỗ ngồi. Thử chọn tình huống để xem điều gì xảy ra tiếp theo.</p>
            <div className="v3-sim">
              <div className="v3-steps" aria-hidden="true" style={{ visibility: step === 4 ? "hidden" : "visible" }}>
                {[0, 1, 2].map((j) => (
                  <span key={j} className={j <= Math.min(step, 2) && step !== 4 ? "on" : ""} />
                ))}
              </div>
              <div aria-live="polite">
                <h3>{DEMO_STATES[step][0]}</h3>
                <p>{DEMO_STATES[step][1]}</p>
              </div>
              <div className="v3-actions v3-sim-actions">
                <button ref={straightBtn} type="button" className="v3-btn v3-btn-green" onClick={() => setStep(step > 2 ? 0 : 4)}>
                  {step > 2 ? "Thử lại" : "Con đã ngồi lại ngay ngắn"}
                </button>
                {step <= 2 && (
                  <button type="button" className="v3-link" onClick={() => setStep(step + 1)}>
                    Con vẫn ngồi lệch
                  </button>
                )}
              </div>
            </div>
            <small>Mô phỏng trên web, không kết nối với đệm thật.</small>
          </div>
        </section>

        {/* CHỌN MẪU ĐỆM — id "skins" giữ cho nút "Mua vỏ đệm" trong app */}
        <section id="ve" className="v3-cream">
          <span id="skins" className="v3-anchor" />
          <div className="v3-wrap v3-split v3-space">
            <div className="v3-product">
              <img key={padAnim} className={padAnim ? "v3-pad-in" : ""} src={A(`${pad.id}.webp`)} alt={pad.name} width="950" height="713" loading="lazy" />
            </div>
            <div>
              <h2>
                Chiếc đệm <em>con tự chọn</em>
              </h2>
              <p>Vỏ vải mềm có thể tháo ra để giặt hoặc đổi mẫu. Bên dưới là lớp đệm êm, cảm biến áp lực và bộ xử lý kết nối không dây với ứng dụng.</p>
              <div className="v3-swatches" role="group" aria-label="Chọn họa tiết">
                {PADS.map((p) => (
                  <button key={p.id} type="button" aria-pressed={p.id === padId} onClick={() => choosePad(p.id)}>
                    <img src={A(`${p.id}.webp`)} alt={p.name} width="950" height="713" />
                  </button>
                ))}
              </div>
              <h3 aria-live="polite">{pad.name}</h3>
              <p>Mua thêm vỏ thay thế với giá {SKIN_PRICE} mỗi chiếc.</p>
              <a className="v3-btn v3-btn-green v3-mt" href="#sp">
                Xem giá ưu đãi <Icon name="arrow" />
              </a>
            </div>
          </div>
        </section>

        {/* GIÁ BASIC VÀ PREMIUM + PHỤ KIỆN */}
        <section id="sp" className="v3-wrap v3-space v3-center">
          <h2>
            Basic và <em>Premium</em>
          </h2>
          <p className="v3-lead">Giá đệm đã gồm ứng dụng Basic. Premium là gói thêm theo tháng cho gia đình muốn theo dõi sâu hơn.</p>
          <div className="v3-plans">
            <article className="v3-card v3-card-violet">
              <h3>SmartPad Basic</h3>
              <strong>{PAD_PRICE}</strong>
              <p>Đã gồm ứng dụng Basic. Dự kiến ra mắt tháng 8/2027.</p>
              <ul className="v3-list">
                {BASIC_FEATURES.map((t) => (
                  <li key={t}>
                    <Icon name="check" size={20} />
                    {t}
                  </li>
                ))}
              </ul>
            </article>
            <article className="v3-card v3-card-mint">
              <h3>SmartPad Premium</h3>
              <strong>
                30.000đ <small>/ tháng</small>
              </strong>
              <p>Dành cho gia đình muốn theo dõi sâu hơn.</p>
              <ul className="v3-list">
                {PREMIUM_FEATURES.map((t) => (
                  <li key={t}>
                    <Icon name="check" size={20} />
                    {t}
                  </li>
                ))}
              </ul>
            </article>
          </div>
          <div className="v3-acc">
            <h3>Phụ kiện bán kèm</h3>
            <div className="v3-acc-list">
              {ACCESSORIES.map((a) => (
                <div key={a.title} className="v3-acc-item">
                  <i className="v3-ic v3-ic-orange">
                    <Icon name={a.icon} size={28} />
                  </i>
                  <div>
                    <b>{a.title}</b>
                    <p>{a.text}</p>
                  </div>
                  <span className="v3-price-tag">{a.price}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="v3-note">Không camera · Không ghi âm · Đệm chỉ đo lực ngồi</p>
        </section>

        {/* ĐẶT TRƯỚC: 2 gói + form bên cạnh. id "thu" (và "dat" cho link cũ) */}
        <section id="thu" className="v3-pale">
          <span id="dat" className="v3-anchor" />
          <div className="v3-wrap v3-space">
            <div className="v3-center">
              <h2>
                Chọn ưu đãi <em>cho gia đình mình</em>
              </h2>
              <p className="v3-lead">
                Giá niêm yết {PAD_PRICE}. Lô đầu tiên gồm {SLOTS_TOTAL} suất, dự kiến ra mắt tháng 8/2027.
              </p>
            </div>
            <div className="v3-preorder">
              <div className="v3-offers" role="radiogroup" aria-label="Chọn gói Early Bird">
                {PLANS.map((p, i) => {
                  const on = p.id === planId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPlanId(p.id)}
                      className={["v3-offer", i === 0 ? "v3-card-violet" : "v3-card-mint", on ? "v3-offer-on" : ""].join(" ")}
                    >
                      <span className="v3-radio" aria-hidden="true" />
                      <span className="v3-offer-label">
                        {p.label}
                        {p.best && <span className="v3-badge">Ưu đãi nhất</span>}
                      </span>
                      <span className="v3-offer-name">{p.name}</span>
                      <span className="v3-offer-price">
                        {p.price} <s>{PAD_PRICE}</s>
                      </span>
                      {p.note && <span className="v3-offer-note">{p.note}</span>}
                      <ul className="v3-list v3-list-sm">
                        {p.perks.map((t) => (
                          <li key={t}>
                            <Icon name="check" size={18} />
                            {t}
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
              <PreorderForm planId={planId} />
            </div>
            <Slots />

            {/* Khối riêng: dùng thử miễn phí. KHÔNG phải gói thứ 3 */}
            <div id="dung-thu" className="v3-trial">
              <i className="v3-ic v3-ic-green">
                <Icon name="gift" size={32} />
              </i>
              <div className="v3-grow">
                <h3>Đăng ký dùng thử miễn phí</h3>
                <p>
                  SmartPad chọn ngẫu nhiên 30 gia đình có con 5–17 tuổi tham gia trải nghiệm. Gia đình được chọn dùng thử đầy đủ tính năng Premium và
                  không bắt buộc mua sau chương trình. Mọi gia đình đủ tiêu chí đều có cơ hội, không phụ thuộc việc đặt cọc.
                </p>
              </div>
              <button type="button" className="v3-btn v3-btn-orange" onClick={() => setTrialOpen(true)}>
                Đăng ký dùng thử
              </button>
            </div>
          </div>
        </section>

        {/* HỎI ĐÁP */}
        <section className="v3-faq" id="faq">
          <div className="v3-wrap v3-split v3-faq-split v3-space">
            <h2>
              Bố mẹ <em>thường hỏi</em>
            </h2>
            <div>
              {FAQ.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="v3-footer">
        <div className="v3-wrap v3-foot-row">
          <a href="#top">
            <img className="v3-logo" src={A("smartpad-dark.svg")} alt="SmartPad" width="190" height="40" />
          </a>
          <a className="v3-contact" href={CONTACT.tel}>
            <Icon name="phone" size={18} />
            {CONTACT.phone}
          </a>
          <a className="v3-contact" href={`mailto:${CONTACT.email}`}>
            <Icon name="mail" size={18} />
            {CONTACT.email}
          </a>
          <a className="v3-contact" href={CONTACT.fanpage} target="_blank" rel="noopener noreferrer">
            <Icon name="messenger" size={18} />
            Fanpage SmartPad
          </a>
          <a href="#top">Về đầu trang ↑</a>
        </div>
        <div className="v3-wrap v3-foot-bottom">
          <p>© 2026 SmartPad · Dự án tham gia cuộc thi P-INNOVATION · Học viện Công nghệ Bưu chính Viễn thông. Sản phẩm nằm trong hệ sinh thái EduNest.One</p>
          <small>Hình ảnh minh họa ý tưởng nhận diện mới. Sản phẩm thực tế có thể khác.</small>
        </div>
      </footer>
      {trialOpen && <TrialModal onClose={() => setTrialOpen(false)} />}
    </div>
  );
}
