import { useEffect, useRef, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase.js";
import "./landing.css";

// Trang giới thiệu + đặt trước (design/v2/html/V2Landing.html). Ảnh lấy từ design/v2/assets, đã chép vào web/public/v2
const A = (name) => `/v2/${name}`;

const PROBLEMS = [
  { n: 1, tone: "red", deco: "deco-flame.svg", title: "Nhắc mãi con vẫn quên", text: "Bố mẹ nhắc “ngồi thẳng lên” cả chục lần mỗi tối, con sửa được vài phút rồi lại cong lưng." },
  { n: 2, tone: "orange", deco: "deco-cloud.svg", title: "Không thể ở cạnh con cả buổi", text: "Bố mẹ bận việc nhà, đi làm về muộn, không biết lúc vắng mặt con ngồi thế nào." },
  { n: 3, tone: "purple", deco: "deco-heart.svg", title: "Phát hiện ra thì đã muộn", text: "Mỏi vai, đau lưng, cong vẹo thường chỉ được để ý khi đã thành thói quen." },
];

const FEATURES = [
  { icon: "mascot-tho-may.svg", title: "Rung nhắc tức thì", text: "Con ngồi lệch hay chồm người quá vài giây, đệm rung nhẹ để con tự chỉnh lại." },
  { icon: "deco-heart.svg", title: "Báo bố mẹ đúng lúc", text: "Bố mẹ chỉ nhận thông báo khi con vẫn ngồi lệch sau 3 lần nhắc, không bị làm phiền liên tục." },
  { icon: "deco-bubble.svg", title: "Theo dõi giờ học", text: "App ghi lại mỗi ngày con đã ngồi học bao lâu." },
  { icon: "deco-leaf.svg", title: "Nhắc nghỉ giải lao", text: "Học liên tục 45 phút, đệm nhắc con đứng dậy nghỉ ngơi." },
  { icon: "deco-star.svg", title: "Sao và huy hiệu", text: "Ngồi đúng được sao, đủ sao mở huy hiệu mới. Con thấy vui như chơi game." },
  { icon: "mascot-robo-bip.svg", title: "Phân tích sức khỏe bằng AI", text: "AI đọc thói quen ngồi của con và gợi ý cách ngồi tốt hơn mỗi tuần.", premium: true },
];

const LAYERS = [
  { n: 1, tone: "orange", title: "Vỏ đệm cá nhân hóa", text: "Chất liệu vải mềm in nhân vật con yêu thích, tháo rời dễ dàng để giặt hoặc đổi mẫu." },
  { n: 2, tone: "cream", title: "Lớp đệm êm nâng đỡ", text: "Nâng đỡ êm ái suốt buổi học, bảo vệ trọn vẹn hệ thống thông minh bên trong." },
  { n: 3, tone: "peach", title: "Hệ thống nhận diện tư thế thông minh", text: "Công nghệ cảm nhận đa điểm theo dõi phân bổ áp lực theo thời gian thực, nhận biết ngay khi con ngồi lệch." },
  { n: 4, tone: "blue", title: "Bộ xử lý trung tâm SmartPad", text: "Phân tích dữ liệu tư thế, kích hoạt rung nhắc tức thì và đồng bộ không dây với app của bố mẹ." },
];

const SKINS = [
  { img: "pad-vu-tru.png", name: "Khám phá vũ trụ", text: "Phi hành gia trên mặt trăng, cho bé mê khám phá", bg: ["#ffffff", "#e6ddff"], hot: true },
  { img: "pad-tho.png", name: "Thỏ ngọt ngào", text: "Thỏ trắng ôm cà rốt, tim hồng dễ thương", bg: ["#ffffff", "#ffe0bd"] },
  { img: "pad-khung-long.png", name: "Khủng long dũng cảm", text: "Khủng long xanh giữa núi đồi", bg: ["#ffffff", "#cfeee9"] },
  { img: "pad-ky-lan.png", name: "Kỳ lân mơ mộng", text: "Kỳ lân cầu vồng bay giữa trời sao", bg: ["#ffffff", "#fff0b3"] },
  { img: "pad-the-thao.png", name: "Thể thao năng động", text: "Quả bóng đá cho bé thích vận động", bg: ["#ffffff", "#ffe8cc"] },
];

const PERKS = [
  ["deco-bubble.svg", "Êm ái, thoáng khí"],
  ["deco-cloud.svg", "Dễ tháo rời, giặt sạch"],
  ["deco-leaf.svg", "An toàn, thân thiện với da"],
  ["deco-flower.svg", "Nhiều mẫu mã, đổi theo sở thích"],
];

// Giá chính thức (chốt 27/12): đệm 899.000đ, Premium 30.000đ/tháng, vỏ đệm 89.000đ. Ra mắt dự kiến tháng 8/2027
const PAD_PRICE = "899.000đ";
const SKIN_PRICE = "89.000đ";

// Phụ kiện bán kèm: đúng 2 món
const ACCESSORIES = [
  { img: "pad-tho.png", title: "Vỏ đệm thay thế", text: "5 mẫu, mua thêm để đổi hoặc thay khi giặt", price: SKIN_PRICE },
  { img: "deco-battery.svg", title: "Bộ pin và sạc SmartPad", text: "Pin dành riêng cho đệm, kèm mạch sạc đi cùng", price: "149.000đ" },
];

// Suất đặt trước lô đầu tiên
const SLOTS_TOTAL = 500; // tổng số suất lô đầu, đã chốt
const SLOTS_BOOKED = null; // số suất đã đặt thật, lấy từ trang quản trị

// Thông tin liên hệ của nhóm (dùng chung cho footer và form đặt trước)
const CONTACT = {
  phone: "039 803 4484",
  tel: "tel:+84398034484",
  email: "smartpadvietnam@gmail.com",
  fanpage: "https://www.facebook.com/profile.php?id=61597859262217",
};

// Icon nét đơn giản, dùng màu chữ hiện tại (currentColor)
function Icon({ name }) {
  const paths = {
    phone: (
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    ),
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
  };
  return (
    <svg className="g-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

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

const MASCOTS = ["gau-mat", "meo-sao-bang", "khung-long-dau", "tho-may", "robo-bip"];

// Thẻ số suất lô đầu. SLOTS_BOOKED = null (chưa có số thật) thì ẩn thanh, chỉ ghi tổng số suất
function Slots() {
  const known = typeof SLOTS_BOOKED === "number";
  const booked = known ? Math.max(0, SLOTS_BOOKED) : 0;
  const left = Math.max(0, SLOTS_TOTAL - booked);
  const pct = Math.min(100, (booked / SLOTS_TOTAL) * 100);
  const fmt = (n) => n.toLocaleString("vi-VN");
  return (
    <div className="g-card g-slots">
      {known ? (
        <>
          <div className="g-slots-row">
            <span>
              Đã đặt {fmt(booked)} / {fmt(SLOTS_TOTAL)} suất
            </span>
            <span className="g-slots-left">Còn {fmt(left)} suất</span>
          </div>
          <div
            className="g-slots-bar"
            role="progressbar"
            aria-label="Số suất đã đặt"
            aria-valuenow={booked}
            aria-valuemin={0}
            aria-valuemax={SLOTS_TOTAL}
          >
            <div style={{ width: `${pct}%` }} />
          </div>
        </>
      ) : (
        <div className="g-slots-row">
          <span>Lô đầu tiên: {fmt(SLOTS_TOTAL)} suất</span>
        </div>
      )}
      <div className="g-row g-gap10">
        <span className="g-chip g-chip-sky">
          <img src={A("deco-cloud.svg")} alt="" />
          Ra mắt dự kiến tháng 8/2027
        </span>
      </div>
    </div>
  );
}

// Hình trang trí: chỉ để nhìn, trình đọc màn hình bỏ qua
function Deco({ name, style }) {
  return <img src={A(name)} alt="" aria-hidden="true" className="g-deco" style={style} />;
}

function Check({ locked }) {
  return locked ? (
    <span className="g-check g-check-lock">
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#5E5785" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="11" width="14" height="10" rx="3" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    </span>
  ) : (
    <span className="g-check">
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5 9-10" />
      </svg>
    </span>
  );
}

function SectionHead({ tag, tagClass = "g-tag-purple", title, text, maxWidth = 760 }) {
  return (
    <div className="g-sec-head" style={{ maxWidth }}>
      <span className={`g-tag ${tagClass}`}>{tag}</span>
      <h2 className="g-h2">{title}</h2>
      {text && <p className="g-p g-p-bold">{text}</p>}
    </div>
  );
}

// Hình 4 lớp của đệm (vẽ lại từ bản thiết kế V2Landing)
function LayersArt() {
  const layer = (y, id, from, to, side) => (
    <g key={id}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <path d={`M20 ${y + 70} L20 ${y + 90} Q20 ${y + 96} 26 ${y + 98} L204 ${y + 164} Q210 ${y + 166} 216 ${y + 164} L394 ${y + 98} Q400 ${y + 96} 400 ${y + 90} L400 ${y + 70}Z`} fill={side} />
      <path d={`M204 ${y + 2} Q210 ${y} 216 ${y + 2} L394 ${y + 66} Q402 ${y + 70} 394 ${y + 74} L216 ${y + 138} Q210 ${y + 140} 204 ${y + 138} L26 ${y + 74} Q18 ${y + 70} 26 ${y + 66}Z`} fill={`url(#${id})`} />
      <path d={`M60 ${y + 64} L200 ${y + 14}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".55" />
    </g>
  );
  const gold = (cx, cy) => (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r="12" fill="url(#lp-gold)" />
      <ellipse cx={cx - 4} cy={cy - 4} rx="4" ry="2.5" fill="#fff" opacity=".8" />
    </g>
  );
  return (
    <svg role="img" aria-label="Cấu tạo đệm SmartPad gồm 4 lớp" width="100%" viewBox="0 0 420 610" style={{ maxWidth: 420 }}>
      <defs>
        <radialGradient id="lp-gold" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#FFF6B0" />
          <stop offset=".6" stopColor="#FFC72C" />
          <stop offset="1" stopColor="#E08A00" />
        </radialGradient>
        <radialGradient id="lp-pinkb" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#FFC2D3" />
          <stop offset=".6" stopColor="#FF5C8A" />
          <stop offset="1" stopColor="#D63367" />
        </radialGradient>
        <linearGradient id="lp-chip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3FA56B" />
          <stop offset="1" stopColor="#1D6B40" />
        </linearGradient>
      </defs>
      <ellipse cx="210" cy="596" rx="170" ry="12" fill="#3B2A7A" opacity=".12" />
      {layer(430, "lp-s430", "#EAF3FF", "#BCD6FF", "#93B5EE")}
      <rect x="182" y="478" width="58" height="32" rx="7" fill="url(#lp-chip)" transform="rotate(20 211 494)" />
      <rect x="192" y="485" width="20" height="12" rx="3" fill="#C9F2DA" opacity=".7" transform="rotate(20 211 494)" />
      <circle cx="140" cy="486" r="14" fill="url(#lp-pinkb)" />
      <ellipse cx="135" cy="481" rx="5" ry="3" fill="#fff" opacity=".8" />
      {layer(290, "lp-s290", "#FFF2E4", "#FFCFA3", "#EDAE76")}
      {[gold(210, 312), gold(370, 360), gold(210, 408), gold(50, 360)]}
      {layer(150, "lp-s150", "#FFFDF3", "#FFEDB8", "#E8D08A")}
      {layer(10, "lp-s10", "#FFD49A", "#F28F38", "#C9692A")}
      <circle cx="182" cy="76" r="9" fill="#2A2350" />
      <circle cx="238" cy="76" r="9" fill="#2A2350" />
      <circle cx="185" cy="73" r="3" fill="#fff" />
      <circle cx="241" cy="73" r="3" fill="#fff" />
      <path d="M198 94 Q210 104 222 94" fill="none" stroke="#2A2350" strokeWidth="4.5" strokeLinecap="round" />
      <ellipse cx="160" cy="90" rx="12" ry="7" fill="#FF9DB5" opacity=".8" />
      <ellipse cx="260" cy="90" rx="12" ry="7" fill="#FF9DB5" opacity=".8" />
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
      <div className="g-form g-form-big g-done" role="status">
        <img src={A("deco-crown.svg")} alt="" className="g-form-crown" />
        <img src={A("mascot-gau-mat.svg")} alt="" className="g-done-mascot" />
        <span className="g-form-title">Đặt trước thành công!</span>
        <p className="g-done-text">
          Cảm ơn bạn đã đặt trước SmartPad! Nhóm sẽ gọi điện xác nhận
          {done.id === "deposit100k" ? " và hướng dẫn đặt cọc 100.000đ" : ""}.
        </p>
        <div className="g-plan-summary">
          <span>
            Gói đã chọn: <b>{done.label} · {done.name}</b>
          </span>
          <span>
            Giá còn <b>{done.price}</b> <s>{PAD_PRICE}</s>
          </span>
        </div>
        <button type="button" className="g-btn g-btn-white g-btn-full" onClick={() => setDone(null)}>
          Đặt cho gia đình khác
        </button>
      </div>
    );
  }

  const field = (key) => (errors[key] ? "g-field g-field-bad" : "g-field");
  const err = (key) => errors[key] && <span className="g-field-err" id={`err-${key}`}>{errors[key]}</span>;

  return (
    <form className="g-form g-form-big" onSubmit={handleSubmit} noValidate>
      <img src={A("deco-crown.svg")} alt="" className="g-form-crown" />
      <span className="g-form-title">Form đặt trước</span>
      <label className={field("name")}>
        Họ và tên *
        <input type="text" value={form.name} onChange={set("name")} autoComplete="name" maxLength={99} placeholder="Nguyễn Văn A" aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} />
        {err("name")}
      </label>
      <div className="g-form-grid">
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
      <fieldset className={`${field("hasChild")} g-fieldset`} aria-describedby={errors.hasChild ? "err-hasChild" : undefined}>
        <legend>Bạn có con trong độ tuổi 5–17 không? *</legend>
        <div className="g-choice-row">
          {["Có", "Không"].map((v) => (
            <label key={v} className={form.hasChild === v ? "g-choice g-choice-on" : "g-choice"}>
              <input type="radio" name="hasChild" value={v} checked={form.hasChild === v} onChange={set("hasChild")} />
              {v}
            </label>
          ))}
        </div>
        {err("hasChild")}
      </fieldset>
      <div className="g-plan-summary">
        <span>
          Gói đang chọn: <b>{plan.label} · {plan.name}</b>
        </span>
        <span>
          Giá còn <b>{plan.price}</b> <s>{PAD_PRICE}</s>
        </span>
      </div>
      {sendError && (
        <div className="g-msg g-msg-err" role="alert">
          {sendError}
        </div>
      )}
      <button type="submit" className="g-btn g-btn-orange g-btn-full g-btn-lg" disabled={sending}>
        <img src={A("deco-crown.svg")} alt="" className="g-btn-icon" />
        {sending ? "Đang gửi…" : plan.button}
      </button>
      <p className="g-help">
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

  const field = (key) => (errors[key] ? "g-field g-field-bad" : "g-field");
  const err = (key) => errors[key] && <span className="g-field-err" id={`terr-${key}`}>{errors[key]}</span>;
  const aria = (key) => ({ "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `terr-${key}` : undefined });

  return (
    <div className="g-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="g-form g-form-big g-modal" role="dialog" aria-modal="true" aria-labelledby="trial-title">
        <button type="button" className="g-modal-x" onClick={onClose} aria-label="Đóng">
          ×
        </button>
        <span className="g-form-title" id="trial-title">
          Đăng ký trải nghiệm SmartPad
        </span>
        {done ? (
          <div className="g-done" role="status">
            <img src={A("deco-gift.svg")} alt="" className="g-done-mascot" />
            <p className="g-done-text">Cảm ơn bạn! SmartPad sẽ chọn ngẫu nhiên 30 gia đình và liên hệ nếu bạn được chọn.</p>
            <button type="button" className="g-btn g-btn-white g-btn-full" onClick={onClose}>
              Đóng
            </button>
          </div>
        ) : (
          <form className="g-col g-gap14" onSubmit={handleSubmit} noValidate>
            <label className={field("parentName")}>
              Họ và tên cha mẹ/người giám hộ *
              <input ref={firstInput} type="text" value={form.parentName} onChange={set("parentName")} autoComplete="name" maxLength={99} placeholder="Nguyễn Văn A" {...aria("parentName")} />
              {err("parentName")}
            </label>
            <div className="g-form-grid">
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
            <div className="g-form-grid">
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
            <span className="g-form-foot">Thông tin chỉ dùng để chọn gia đình tham gia trải nghiệm, không chia sẻ cho bên thứ ba.</span>
            {sendError && (
              <div className="g-msg g-msg-err" role="alert">
                {sendError}
              </div>
            )}
            <button type="submit" className="g-btn g-btn-orange g-btn-full g-btn-lg" disabled={sending}>
              {sending ? "Đang gửi…" : "Gửi đăng ký"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function Landing() {
  const [planId, setPlanId] = useState(DEFAULT_PLAN);
  const [trialOpen, setTrialOpen] = useState(false);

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
  return (
    <div className="g-page">
      <header className="g-header">
        <div className="g-wrap">
          <div className="g-nav-bar">
            <a href="#" className="g-logo">
              <img src={A("mascot-gau-mat.svg")} alt="" />
              SmartPad
            </a>
            <nav aria-label="Trang" className="g-nav">
              <a href="#sp">Sản phẩm</a>
              <a href="#tn">Tính năng</a>
              <a href="#ve">Vỏ đệm &amp; phụ kiện</a>
              <a href="#thu">Đặt trước</a>
            </nav>
            <a href="#thu" className="g-btn g-btn-orange g-btn-sm">
              <img src={A("deco-crown.svg")} alt="" className="g-btn-icon g-btn-icon-sm" />
              Đặt trước ngay
            </a>
          </div>
        </div>
      </header>

      {/* HERO: nỗi lo của bố mẹ */}
      <section className="g-hero g-hero-pain">
        <Deco name="deco-cloud.svg" style={{ left: "34%", top: -6, width: 120 }} />
        <Deco name="deco-cloud.svg" style={{ right: "4%", top: 6, width: 180 }} />
        <Deco name="deco-sparkle.svg" style={{ left: "44%", top: 40, width: 34 }} />
        <div className="g-wrap g-hero-grid">
          <div className="g-col g-gap20">
            <span className="g-tag g-tag-pink">Nỗi lo của bố mẹ có con đi học</span>
            <h1 className="g-h1 g-h1-sm">
              Con ngồi học mỗi tối, <span>nhưng ngồi có đúng không?</span>
            </h1>
            <p className="g-lead">
              Bố mẹ không thể ngồi cạnh con suốt buổi học. Chỉ cần vài tuần ngồi lệch, chồm người hay ngồi lì quá lâu, dáng ngồi sai sẽ thành
              thói quen khó sửa.
            </p>
            <div className="g-row g-gap16">
              <a href="#thu" className="g-btn g-btn-orange g-btn-lg">
                Đặt trước ngay
              </a>
              <a href="#sp" className="g-btn g-btn-white g-btn-lg">
                Xem sản phẩm
              </a>
            </div>
          </div>
          <div className="g-hero-art">
            <div className="g-photo">
              <img src={A("photo-boy.jpg")} alt="Bé đang ngồi học, người chồm về phía bàn" />
            </div>
            <div className="g-bubble">
              <img src={A("deco-heart.svg")} alt="" />
              <span>Lại chồm người rồi, lưng con cong quá!</span>
            </div>
            <img src={A("mascot-gau-mat.svg")} alt="" className="g-hero-bear" style={{ width: 100, height: 100 }} />
            <img src={A("mascot-khung-long-dau.svg")} alt="" className="g-hero-dino" />
          </div>
        </div>
        <div className="g-wrap g-problems">
          {PROBLEMS.map((p) => (
            <div key={p.n} className="g-card g-step">
              <img src={A(p.deco)} alt="" className="g-step-deco g-step-deco-sm" />
              <span className={`g-num-solid g-num-solid-${p.tone}`}>{p.n}</span>
              <span className="g-step-title">{p.title}</span>
              <span className="g-muted">{p.text}</span>
            </div>
          ))}
        </div>
        {/* Khối cảnh báo về cong vẹo cột sống (thay cho dòng số liệu giữ chỗ) */}
        <div className="g-wrap">
          <div className="g-card g-alert">
            <img src={A("deco-flame.svg")} alt="" className="g-alert-icon" />
            <div className="g-col g-gap12">
              <p className="g-alert-lead">Đừng chủ quan khi thấy con chỉ hơi cúi đầu hay ngồi lệch một chút!</p>
              <p className="g-alert-text">
                Nhiều đợt sàng lọc học đường tại Việt Nam ghi nhận tỷ lệ cong vẹo cột sống lên tới <mark>17% – 36%</mark> và đặc biệt có
                nguy cơ tăng cao. Đáng sợ nhất là căn bệnh này <b>không hề gây đau ở giai đoạn đầu</b> — nó âm thầm bẻ cong cột sống con mỗi
                ngày qua chính thói quen của trẻ trong cuộc sống, đặc biệt là việc ngồi sai tư thế.
              </p>
              <p className="g-alert-text">
                Đừng đợi đến khi vai con lệch hẳn, dáng gù mất tự tin, thậm chí chèn ép lồng ngực mới hối hận chạy chữa tốn kém. Chỉ cần
                điều chỉnh đúng tư thế ngồi ngay hôm nay, bố mẹ đã giúp con giảm tới <mark className="g-mark-green">88%</mark> nguy cơ gánh
                hậu quả này suốt đời!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SẢN PHẨM + 2 GÓI */}
      <section id="sp" className="g-sec g-sec-sky g-sec-white">
        <Deco name="deco-sparkle.svg" style={{ right: "6%", top: 70, width: 36 }} />
        <div className="g-wrap g-col g-gap36">
          <div className="g-split">
            <SectionHead
              tag="SẢN PHẨM"
              title="SmartPad – đệm ngồi thông minh, nhắc con ngồi đúng thay bố mẹ"
              text="Trông như một chiếc đệm ngồi êm, có vỏ in hình nhân vật bé thích. Bên trong là hệ thống nhận diện tư thế thông minh, hoạt động theo thời gian thực. Khi con ngồi lệch, đệm rung nhẹ nhắc ngay. Bố mẹ theo dõi mọi thứ trên app điện thoại."
            />
            <div className="g-product">
              <div className="g-product-glow" />
              <img src={A("pad-vu-tru.png")} alt="Đệm SmartPad mẫu Khám phá vũ trụ" className="g-product-img" />
            </div>
          </div>
          <div className="g-plans">
            <div className="g-card g-plan">
              <div className="g-col g-gap8">
                <span className="g-plan-name">SmartPad Basic</span>
                <span className="g-tag g-tag-green">Mọi gia đình mua đệm</span>
              </div>
              <span className="g-price">
                {PAD_PRICE} <small>đã gồm app Basic</small>
              </span>
              <span className="g-muted g-launch">Dự kiến ra mắt tháng 8/2027</span>
              <ul className="g-list">
                {["Rung nhắc khi bé ngồi lệch", "Báo bố mẹ sau 3 lần nhắc mà bé chưa chỉnh", "Thời gian học mỗi ngày", "Nhắc nghỉ sau 45 phút học liên tục"].map((t) => (
                  <li key={t}>
                    <Check />
                    {t}
                  </li>
                ))}
              </ul>
              <a href="#thu" className="g-btn g-btn-orange g-self-start">
                Đặt trước ngay
              </a>
            </div>
            <div className="g-card g-plan g-plan-plus">
              <img src={A("deco-crown.svg")} alt="" className="g-plan-crown" />
              <div className="g-col g-gap8">
                <span className="g-plan-name">SmartPad Premium</span>
                <span className="g-tag g-tag-yellow">Gia đình muốn theo dõi sâu hơn</span>
              </div>
              <span className="g-price">
                30.000đ <small>/ tháng</small>
              </span>
              <ul className="g-list">
                {["Mọi tính năng của bản Basic", "Trợ lý hỗ trợ sức khỏe tư thế bằng AI", "Thời khóa biểu", "Quản lý nhiều bé trên một tài khoản"].map((t) => (
                  <li key={t}>
                    <Check />
                    {t}
                  </li>
                ))}
              </ul>
              <a href="#tn" className="g-btn g-btn-white g-self-start">
                Tìm hiểu Premium
              </a>
            </div>
          </div>
          <div className="g-row g-gap10 g-justify-center">
            {["Không camera", "Không ghi âm", "Đệm chỉ đo lực ngồi"].map((t) => (
              <span key={t} className="g-chip">
                <span className="g-dot" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* TÍNH NĂNG */}
      <section id="tn" className="g-sec g-sec-pale">
        <Deco name="deco-star.svg" style={{ right: "8%", top: 60, width: 54, transform: "rotate(14deg)" }} />
        <div className="g-wrap g-col g-gap36">
          <SectionHead tag="TÍNH NĂNG" tagClass="g-tag-white-green" title="Ngồi đúng thành thói quen, không cần bố mẹ nhắc" />
          <div className="g-features">
            {FEATURES.map((f) => (
              <div key={f.title} className={f.premium ? "g-card g-feature g-feature-premium" : "g-card g-feature"}>
                <span className="g-feature-icon">
                  <img src={A(f.icon)} alt="" />
                </span>
                <span className="g-feature-title">{f.title}</span>
                <span className="g-muted">{f.text}</span>
                {f.premium ? (
                  <span className="g-mini-tag g-mini-tag-premium">
                    <img src={A("deco-crown.svg")} alt="" />
                    Premium
                  </span>
                ) : (
                  <span className="g-mini-tag">Basic</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VỎ ĐỆM, BÊN TRONG ĐỆM, PHỤ KIỆN — id "skins" giữ cho nút "Mua vỏ đệm" trong app */}
      <section id="ve" className="g-sec g-sec-white">
        <span id="skins" className="g-anchor" />
        <Deco name="deco-heart.svg" style={{ right: "5%", top: 90, width: 46, transform: "rotate(12deg)" }} />
        <Deco name="deco-sparkle.svg" style={{ left: "40%", top: 60, width: 32 }} />
        <div className="g-wrap g-col g-gap32">
          <SectionHead
            tag="HÌNH ẢNH SẢN PHẨM"
            tagClass="g-tag-white"
            title="Bộ sưu tập vỏ đệm – đa phong cách, đúng sở thích"
            text="Vỏ đệm tháo rời bằng khóa kéo."
          />
          <div className="g-row g-gap12 g-perks">
            {PERKS.map(([icon, t]) => (
              <span key={t} className="g-perk">
                <img src={A(icon)} alt="" />
                {t}
              </span>
            ))}
          </div>
          <div className="g-skins">
            {SKINS.map((s) => (
              <div key={s.img} className="g-skin" style={{ background: `linear-gradient(160deg, ${s.bg[0]}, ${s.bg[1]})` }}>
                {s.hot && <span className="g-skin-hot">Nổi bật</span>}
                <div className="g-skin-glow" />
                <img src={A(s.img)} alt={`Vỏ đệm SmartPad mẫu ${s.name}`} className={s.hot ? "g-skin-img g-skin-fade" : "g-skin-img"} />
                <span className="g-skin-name">{s.name}</span>
                <span className="g-skin-text">{s.text}</span>
                <span className="g-skin-price">{SKIN_PRICE}</span>
              </div>
            ))}
          </div>

          <div className="g-layers" style={{ marginTop: 20 }}>
            <div className="g-card g-layers-art">
              <LayersArt />
            </div>
            <div className="g-col g-gap20">
              <h3 className="g-h3">Bên trong chiếc đệm</h3>
              {LAYERS.map((l) => (
                <div key={l.n} className="g-layer">
                  <span className={`g-num g-num-${l.tone}`}>{l.n}</span>
                  <div className="g-col g-gap2">
                    <span className="g-layer-title">{l.title}</span>
                    <span className="g-muted">{l.text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <h3 className="g-h3" style={{ marginTop: 20 }}>
            Phụ kiện bán kèm
          </h3>
          <div className="g-accessories">
            {ACCESSORIES.map((a) => (
              <div key={a.title} className="g-card g-acc">
                <span className="g-acc-icon">
                  <img src={A(a.img)} alt="" />
                </span>
                <div className="g-col g-gap4 g-grow">
                  <span className="g-acc-title">{a.title}</span>
                  <span className="g-acc-text">{a.text}</span>
                </div>
                <span className="g-acc-price">{a.price}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ĐẶT TRƯỚC — id "thu": form Google dẫn link tới /#thu */}
      <section id="thu" className="g-sec g-sec-pale">
        <span id="dat" className="g-anchor" />
        <Deco name="deco-star.svg" style={{ left: "3%", top: 50, width: 50, transform: "rotate(-12deg)" }} />
        <div className="g-wrap g-col g-gap40">
          <div className="g-preorder">
            <div className="g-col g-gap22 g-preorder-left">
              <SectionHead
                tag="PRE-ORDER · LÔ ĐẦU TIÊN"
                tagClass="g-tag-white"
                title="Ưu đãi Early Bird – đăng ký trước tháng 8/2027"
                text="Chọn 1 trong 2 gói dưới đây rồi điền form để giữ ưu đãi cho lô đầu tiên."
              />
              <div className="g-tiers" role="radiogroup" aria-label="Chọn gói Early Bird">
                {PLANS.map((p) => {
                  const on = p.id === planId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPlanId(p.id)}
                      className={["g-card g-tier", p.best ? "g-tier-best" : "", on ? "g-tier-on" : ""].join(" ")}
                    >
                      {p.best && <span className="g-tier-badge">Ưu đãi nhất</span>}
                      <span className="g-tier-radio" aria-hidden="true" />
                      <span className="g-tier-label">{p.label}</span>
                      <span className="g-tier-name">{p.name}</span>
                      <span className="g-tier-price">
                        <s>{PAD_PRICE}</s>
                        {p.price}
                      </span>
                      {p.note && <span className="g-tier-note">{p.note}</span>}
                      <ul className="g-tier-perks">
                        {p.perks.map((t) => (
                          <li key={t}>
                            <Check />
                            {t}
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>
            <PreorderForm planId={planId} />
          </div>

          <Slots />

          <div className="g-row g-gap2 g-justify-center g-mascots">
            {MASCOTS.map((m) => (
              <img key={m} src={A(`mascot-${m}.svg`)} alt="" className="g-mascot g-mascot-74" />
            ))}
          </div>

          {/* Khối riêng: dùng thử miễn phí. KHÔNG phải gói thứ 3 */}
          <div id="dung-thu" className="g-card g-trial">
            <img src={A("deco-gift.svg")} alt="" className="g-trial-icon" />
            <div className="g-col g-gap8 g-grow">
              <span className="g-tag g-tag-green">Chương trình riêng</span>
              <h3 className="g-h3">Đăng ký dùng thử miễn phí</h3>
              <p className="g-muted g-trial-text">
                SmartPad chọn ngẫu nhiên 30 gia đình có con 5–17 tuổi tham gia trải nghiệm. Gia đình được chọn dùng thử đầy đủ tính năng
                Premium và không bắt buộc mua sau chương trình. Mọi gia đình đủ tiêu chí đều có cơ hội, không phụ thuộc việc đặt cọc.
              </p>
            </div>
            <button type="button" className="g-btn g-btn-orange g-btn-lg" onClick={() => setTrialOpen(true)}>
              Đăng ký dùng thử
            </button>
          </div>
        </div>
      </section>

      {/* KÊU GỌI CUỐI TRANG */}
      <section className="g-sec g-sec-cta">
        <div className="g-wrap">
          <div className="g-signup">
            <Deco name="deco-cloud.svg" style={{ left: -20, bottom: -14, width: 200, opacity: 0.9 }} />
            <Deco name="deco-star.svg" style={{ left: "46%", top: 22, width: 46, transform: "rotate(14deg)" }} />
            <Deco name="deco-sparkle.svg" style={{ left: "8%", top: 26, width: 30 }} />
            <div className="g-col g-gap14 g-rel">
              <h2 className="g-h2 g-h2-cta">Giúp con ngồi đúng ngay từ hôm nay</h2>
              <p className="g-p g-p-cta">
                Mỗi buổi học là một cơ hội để con tập thói quen tốt. Để SmartPad nhắc con, bố mẹ yên tâm làm việc của mình.
              </p>
              <div className="g-row g-gap14">
                <a href="#thu" className="g-btn g-btn-orange g-btn-56">
                  Đặt trước ngay
                </a>
                <a href="#dung-thu" className="g-btn g-btn-white g-btn-56">
                  Đăng ký dùng thử miễn phí
                </a>
              </div>
            </div>
            <div className="g-cta-art">
              <img src={A("pad-khung-long.png")} alt="Đệm SmartPad mẫu Khủng long dũng cảm" />
            </div>
          </div>
        </div>
      </section>

      <footer className="g-footer g-footer-big">
        <div className="g-wrap g-footer-grid">
          <div className="g-col g-gap10">
            <span className="g-footer-logo">
              <img src={A("mascot-gau-mat.svg")} alt="" />
              SmartPad
            </span>
            <span className="g-footer-muted">Đệm ngồi thông minh cho bé 5–17 tuổi</span>
          </div>
          <div className="g-footer-col">
            <span className="g-footer-head">Sản phẩm</span>
            <a href="#sp">SmartPad Basic</a>
            <a href="#sp">SmartPad Premium</a>
            <a href="#ve">Bộ sưu tập vỏ đệm</a>
            <a href="#ve">Phụ kiện</a>
          </div>
          <div className="g-footer-col">
            <span className="g-footer-head">Hỗ trợ</span>
            <span>Câu hỏi thường gặp</span>
            <span>Hướng dẫn sử dụng</span>
            <span>Chính sách bảo hành</span>
            <span>Chính sách dữ liệu trẻ em</span>
          </div>
          <div className="g-footer-col">
            <span className="g-footer-head">Liên hệ</span>
            <a className="g-contact" href={CONTACT.tel}>
              <Icon name="phone" />
              {CONTACT.phone}
            </a>
            <a className="g-contact" href={`mailto:${CONTACT.email}`}>
              <Icon name="mail" />
              {CONTACT.email}
            </a>
            <a className="g-contact" href={CONTACT.fanpage} target="_blank" rel="noopener noreferrer">
              <Icon name="messenger" />
              SmartPad
            </a>
          </div>
        </div>
        <div className="g-wrap g-footer-bottom">
          © 2026 SmartPad · Dự án tham gia cuộc thi P-INNOVATION · Học viện Công nghệ Bưu chính Viễn thông. Sản phẩm nằm trong hệ sinh thái
          EduNest.One
        </div>
      </footer>
      {trialOpen && <TrialModal onClose={() => setTrialOpen(false)} />}
    </div>
  );
}
