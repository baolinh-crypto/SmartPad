import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase.js";
import { HeroArt, KidArt, PhoneArt } from "../components/Illustrations.jsx";
import { PRICE_OPTIONS } from "../utils.js";

const STEPS = [
  { n: 1, title: "Lấy mốc", text: "Bốn cảm biến lực ghi lại cách con ngồi cân bằng đầu buổi học." },
  { n: 2, title: "Rung nhắc nhẹ", text: "Con dồn người về một bên đủ lâu, đệm rung để con tự chỉnh." },
  { n: 3, title: "Báo phụ huynh", text: "Vẫn chưa chỉnh: rung lần hai và gửi thông báo về điện thoại." },
  { n: 4, title: "Nhắc nghỉ", text: "Ngồi liên tục quá lâu, đệm nhắc con đứng dậy vận động." },
];

const FEATURES = [
  { title: "Sao thưởng và huy hiệu", text: "Tích sao khi ngồi đúng, đổi lấy phần thưởng bố mẹ đặt." },
  { title: "AI hiểu thói quen của con", text: "Sau 14 ngày, ngưỡng nhắc được chỉnh theo cách ngồi của riêng con." },
  { title: "Riêng tư tuyệt đối", text: "Không camera, không ghi âm. Chỉ đo lực dưới mặt đệm." },
  { title: "Kết nối hệ sinh thái VIKA", text: "Phối hợp với robot Vika và VocaMate AI trong cùng góc học tập." },
];

// Kiểm tra email hoặc số điện thoại Việt Nam (đơn giản)
function isContactValid(s) {
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phone = /^(\+?84|0)\d{8,10}$/;
  return email.test(s) || phone.test(s.replace(/[\s.-]/g, ""));
}

function SignupForm() {
  const [form, setForm] = useState({ name: "", contact: "", childAge: "", price: PRICE_OPTIONS[0], note: "" });
  const [status, setStatus] = useState({ type: "", text: "" }); // type: "" | "ok" | "error"
  const [sending, setSending] = useState(false);

  // Hàm chung để cập nhật 1 ô trong form
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const name = form.name.trim();
    const contact = form.contact.trim();
    const age = Number(form.childAge);

    if (!name || !contact || !form.childAge) {
      setStatus({ type: "error", text: "Vui lòng nhập họ tên, số điện thoại / email và tuổi của con." });
      return;
    }
    if (name.length >= 100 || contact.length >= 100) {
      setStatus({ type: "error", text: "Họ tên hoặc liên hệ quá dài (tối đa 99 ký tự)." });
      return;
    }
    if (!isContactValid(contact)) {
      setStatus({ type: "error", text: "Số điện thoại hoặc email chưa đúng định dạng." });
      return;
    }
    if (!Number.isInteger(age) || age < 1 || age > 18) {
      setStatus({ type: "error", text: "Tuổi của con phải là số từ 1 đến 18." });
      return;
    }

    setSending(true);
    setStatus({ type: "", text: "" });
    try {
      // Luật bảo mật chỉ chấp nhận đúng 7 trường này, status phải là "new"
      await addDoc(collection(db, "signups"), {
        name,
        contact,
        childAge: age,
        price: form.price,
        note: form.note.trim(),
        status: "new",
        createdAt: serverTimestamp(),
      });
      setStatus({ type: "ok", text: "Cảm ơn bạn! Nhóm SmartPad đã nhận đăng ký và sẽ liên hệ trong vài ngày tới." });
      setForm({ name: "", contact: "", childAge: "", price: PRICE_OPTIONS[0], note: "" });
    } catch (err) {
      console.error(err);
      setStatus({ type: "error", text: "Gửi đăng ký không thành công. Vui lòng kiểm tra mạng và thử lại." });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="lp-form" onSubmit={handleSubmit} noValidate>
      <label className="lp-field">
        Họ tên phụ huynh
        <input type="text" value={form.name} onChange={set("name")} autoComplete="name" maxLength={99} />
      </label>
      <label className="lp-field">
        Số điện thoại / Email
        <input type="text" value={form.contact} onChange={set("contact")} autoComplete="email" maxLength={99} />
      </label>
      <div className="lp-form-row">
        <label className="lp-field lp-field-age">
          Tuổi của con
          <input type="number" min="1" max="18" inputMode="numeric" value={form.childAge} onChange={set("childAge")} />
        </label>
        <label className="lp-field lp-field-price">
          Mức giá chấp nhận
          <select value={form.price} onChange={set("price")}>
            {PRICE_OPTIONS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="lp-field">
        Ghi chú (không bắt buộc)
        <textarea rows={2} value={form.note} onChange={set("note")} maxLength={500} placeholder="vd. giờ có thể gọi, loại ghế con đang dùng" />
      </label>
      {status.text && <div className={status.type === "ok" ? "form-success" : "form-error"}>{status.text}</div>}
      <button type="submit" className="lp-submit" disabled={sending}>
        {sending ? "Đang gửi..." : "Gửi đăng ký"}
      </button>
    </form>
  );
}

export default function Landing() {
  return (
    <div className="lp">
      <header className="lp-header lp-wrap">
        <span className="lp-logo">
          Smart<span>Pad</span>
        </span>
        <nav className="lp-nav">
          <a href="#cach">Cách hoạt động</a>
          <a href="#goi">Gói dịch vụ</a>
          <a href="#dangky" className="lp-nav-cta">
            Đăng ký dùng thử
          </a>
        </nav>
      </header>

      <section className="lp-hero lp-wrap">
        <div className="lp-hero-text">
          <span className="lp-eyebrow">ĐỆM NGỒI THÔNG MINH CHO TRẺ EM</span>
          <h1>Con tự ngồi đúng khi học, cha mẹ yên tâm làm việc</h1>
          <p>
            SmartPad đặt lên ghế học sẵn có. Khi con ngồi lệch quá lâu, đệm rung nhẹ để con tự chỉnh. Nếu con vẫn ngồi sai sau nhiều lần
            nhắc, điện thoại của bạn mới nhận thông báo.
          </p>
          <div className="lp-hero-btns">
            <a href="#dangky" className="lp-btn-primary">
              Đăng ký dùng thử miễn phí
            </a>
            <a href="#cach" className="lp-btn-outline">
              Xem cách hoạt động
            </a>
          </div>
          <div className="lp-checks">
            <span>✓ Không camera, không ghi âm</span>
            <span>✓ Hợp nhiều loại ghế</span>
            <span>✓ Cho trẻ 5–17 tuổi</span>
          </div>
        </div>
        <div className="lp-hero-art">
          <HeroArt />
        </div>
      </section>

      <section id="cach" className="lp-dark">
        <div className="lp-wrap lp-section lp-gap32">
          <h2>Hai mức nhắc, để con tự giác trước</h2>
          <div className="lp-grid4">
            {STEPS.map((s) => (
              <div key={s.n} className="lp-step">
                <span className="lp-step-n">{s.n}</span>
                <span className="lp-step-title">{s.title}</span>
                <span className="lp-step-text">{s.text}</span>
              </div>
            ))}
          </div>
          <div className="lp-art-row">
            <KidArt />
            <PhoneArt />
          </div>
        </div>
      </section>

      <section id="tuoi" className="lp-wrap lp-section lp-section-notbottom lp-gap28">
        <h2>Phù hợp với từng lứa tuổi</h2>
        <div className="lp-row">
          <div className="lp-age-card">
            <span className="lp-tag lp-tag-rust">5–11 TUỔI · PHỤ HUYNH ĐỒNG HÀNH</span>
            <span className="lp-age-title">Con tập thói quen, bố mẹ cùng theo dõi</span>
            <span className="lp-age-text">Rung và đèn dễ hiểu, sao thưởng sau mỗi buổi học, bố mẹ nhận thông báo khi con cần giúp.</span>
          </div>
          <div className="lp-age-card">
            <span className="lp-tag lp-tag-teal">12–17 TUỔI · TỰ QUẢN</span>
            <span className="lp-age-title">Con tự quản lý giờ học của mình</span>
            <span className="lp-age-text">
              App riêng cho con với hẹn giờ học và điểm tư thế; bố mẹ nhận tóm tắt tuần, con quyết định chia sẻ thêm gì.
            </span>
          </div>
        </div>
        <div className="lp-grid4">
          {FEATURES.map((f) => (
            <div key={f.title} className="lp-feature">
              <span className="lp-feature-title">{f.title}</span>
              <span className="lp-feature-text">{f.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="goi" className="lp-wrap lp-section lp-gap28">
        <h2>Chọn gói phù hợp</h2>
        <div className="lp-row">
          <div className="lp-plan">
            <span className="lp-plan-tag lp-tag-teal">BASIC · kèm đệm</span>
            {/* Giá chưa chốt – giữ chỗ giống thiết kế */}
            <span className="lp-plan-price">[GIÁ ĐỆM]</span>
            <ul>
              <li>Rung nhắc ngồi lệch và nhắc nghỉ</li>
              <li>Thông báo khi con vẫn ngồi lệch</li>
              <li>Trạng thái realtime, lịch sử 7 ngày</li>
            </ul>
          </div>
          <div className="lp-plan lp-plan-dark">
            <span className="lp-plan-tag lp-tag-peach">PREMIUM · theo tháng</span>
            <span className="lp-plan-price">[GIÁ/THÁNG]</span>
            <ul>
              <li>Mọi tính năng Basic</li>
              <li>Thống kê tuần/tháng, báo cáo cuối tuần</li>
              <li>Lịch học và cảnh báo khi con chưa vào bàn</li>
              <li>Lịch sử không giới hạn, nhiều hồ sơ con</li>
            </ul>
          </div>
        </div>
        <div className="lp-pro">
          <span className="lp-pro-tag">BẢN PRO · SẮP RA MẮT</span>
          <span className="lp-pro-text">Điều hòa nhiệt độ mặt đệm: thông gió, sưởi ấm, cảm biến nhiệt và tự ngắt an toàn.</span>
        </div>
      </section>

      <section id="doitac" className="lp-dark">
        <div className="lp-wrap lp-partner">
          <div className="lp-partner-text">
            <h2>Dành cho đối tác</h2>
            <span>
              Trung tâm học thêm, trung tâm kỹ năng, đơn vị sản xuất bàn ghế học tập và cửa hàng thiết bị giáo dục có thể triển khai SmartPad
              cho học viên và khách hàng.
            </span>
          </div>
          <a href="#dangky" className="lp-btn-peach">
            Liên hệ hợp tác
          </a>
        </div>
      </section>

      <section id="dangky" className="lp-sand">
        <div className="lp-wrap lp-section lp-signup">
          <div className="lp-signup-text">
            <h2>Tham gia dùng thử</h2>
            <p>
              Nhóm đang tìm các gia đình có con học tại nhà để dùng thử SmartPad và góp ý. Mọi dữ liệu thử nghiệm chỉ dùng mã phiên, có sự
              đồng ý của phụ huynh.
            </p>
          </div>
          <SignupForm />
        </div>
      </section>

      <footer className="lp-footer lp-wrap">
        <span>SmartPad · Dự án ươm tạo [TÊN TRƯỜNG/CHƯƠNG TRÌNH]</span>
        <span>Liên hệ: [EMAIL NHÓM]</span>
      </footer>
    </div>
  );
}
