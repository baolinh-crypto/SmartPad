// Ảnh minh họa vẽ bằng SVG thay cho ảnh chụp trong thiết kế (ảnh gốc chưa có file).
// Khi có ảnh thật, chỉ cần thay <HeroArt /> bằng <img src="..." className="hero-img" />.

// Ghế học có đệm SmartPad, nối dây với hộp điều khiển trên bàn
export function HeroArt() {
  return (
    <svg className="art art-hero" viewBox="0 0 560 400" role="img" aria-label="Đệm SmartPad trên ghế học, nối với hộp điều khiển trên bàn" preserveAspectRatio="xMidYMid slice">
      <rect width="560" height="400" fill="#F1E9DC" />
      <rect y="300" width="560" height="100" fill="#E2D8C8" />
      {/* bàn học */}
      <rect x="300" y="170" width="230" height="16" rx="6" fill="#1F3A44" />
      <rect x="318" y="186" width="12" height="130" fill="#264955" />
      <rect x="500" y="186" width="12" height="130" fill="#264955" />
      {/* hộp điều khiển + đèn */}
      <rect x="430" y="138" width="64" height="32" rx="10" fill="#FFFDF9" stroke="#CFC6B8" />
      <circle cx="448" cy="154" r="5" fill="#1E8C82" />
      <rect x="460" y="150" width="24" height="8" rx="4" fill="#E2D8C8" />
      {/* sách */}
      <rect x="340" y="150" width="70" height="10" rx="3" fill="#E9A08C" />
      <rect x="346" y="140" width="60" height="10" rx="3" fill="#B5523B" />
      {/* ghế */}
      <rect x="120" y="90" width="20" height="160" rx="8" fill="#264955" />
      <rect x="128" y="96" width="120" height="110" rx="24" fill="#2E5460" />
      <rect x="110" y="236" width="190" height="18" rx="8" fill="#264955" />
      <rect x="130" y="254" width="12" height="70" fill="#1F3A44" />
      <rect x="268" y="254" width="12" height="70" fill="#1F3A44" />
      {/* đệm SmartPad với 4 cảm biến */}
      <rect x="120" y="212" width="170" height="30" rx="14" fill="#B5523B" />
      <circle cx="148" cy="227" r="5" fill="#FFF8F3" />
      <circle cx="182" cy="227" r="5" fill="#FFF8F3" />
      <circle cx="228" cy="227" r="5" fill="#FFF8F3" />
      <circle cx="262" cy="227" r="5" fill="#FFF8F3" />
      {/* dây nối */}
      <path d="M290 228 C 360 228, 380 200, 430 160" stroke="#1F3A44" strokeWidth="3" fill="none" strokeDasharray="6 6" />
      {/* sóng rung */}
      <path d="M200 196 q 8 -8 16 0" stroke="#B5523B" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M192 184 q 16 -14 32 0" stroke="#E9A08C" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Bé chồm người khi viết bài
export function KidArt() {
  return (
    <svg className="art art-wide" viewBox="0 0 480 280" role="img" aria-label="Bé chồm người khi viết bài trên đệm SmartPad" preserveAspectRatio="xMidYMid slice">
      <rect width="480" height="280" fill="#264955" />
      <rect x="250" y="150" width="210" height="14" rx="6" fill="#C9DCD9" />
      <rect x="290" y="138" width="80" height="12" rx="3" fill="#FFFDF9" />
      {/* bé */}
      <circle cx="250" cy="92" r="28" fill="#E9A08C" />
      <path d="M222 80 q 28 -36 58 0 q -30 -14 -58 0z" fill="#1F3A44" />
      <path d="M170 210 C 170 150, 200 120, 240 118 L 290 140 L 280 152 L 236 140 C 214 150, 206 180, 210 210z" fill="#FBF7F0" />
      {/* ghế + đệm */}
      <rect x="140" y="206" width="130" height="20" rx="10" fill="#B5523B" />
      <rect x="150" y="226" width="10" height="54" fill="#1F3A44" />
      <rect x="250" y="226" width="10" height="54" fill="#1F3A44" />
      <path d="M236 70 l 18 -18" stroke="#E9A08C" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Mẹ nhận cảnh báo trên điện thoại
export function PhoneArt() {
  return (
    <svg className="art art-wide" viewBox="0 0 480 280" role="img" aria-label="Mẹ nhận cảnh báo SmartPad trên điện thoại" preserveAspectRatio="xMidYMid slice">
      <rect width="480" height="280" fill="#2E5460" />
      <rect x="180" y="30" width="130" height="240" rx="22" fill="#1F3A44" />
      <rect x="190" y="44" width="110" height="214" rx="14" fill="#FBF7F0" />
      <rect x="198" y="64" width="94" height="58" rx="12" fill="#FFFDF9" stroke="#E2D8C8" />
      <rect x="206" y="72" width="16" height="16" rx="5" fill="#B5523B" />
      <rect x="228" y="74" width="54" height="6" rx="3" fill="#1F3A44" />
      <rect x="228" y="84" width="40" height="5" rx="2.5" fill="#5E6A70" />
      <rect x="206" y="98" width="76" height="5" rx="2.5" fill="#CFC6B8" />
      <rect x="206" y="108" width="60" height="5" rx="2.5" fill="#CFC6B8" />
      <rect x="198" y="132" width="94" height="40" rx="12" fill="#1F3A44" />
      <rect x="206" y="142" width="50" height="6" rx="3" fill="#E9A08C" />
      <rect x="206" y="154" width="70" height="5" rx="2.5" fill="#C9DCD9" />
      <circle cx="330" cy="60" r="16" fill="#B5523B" />
      <path d="M330 51 v11 M330 68 v1" stroke="#FFF8F3" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
