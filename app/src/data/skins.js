// Vỏ đệm (skin) — design/v2/README.md, màn V2Skins.
// Mỗi vỏ có giá bằng sao, ảnh thật (đã tách nền), màu ô trong lưới và màu nền app khi đang dùng.
//
// Dữ liệu lưu trong hồ sơ con: children/{id}.skins = { active, owned: [...] }
// Sao đã tiêu (mở vỏ, đổi phần thưởng) cộng dồn ở children/{id}.starsSpent.
export const SKINS = [
  {
    id: "vu-tru", name: "Khám phá vũ trụ", price: 0,
    image: require("../../assets/pads/pad-vu-tru.png"),
    tile: ["#E6EEFF", "#B9CCFF"],
    bg: ["#FFCFE6", "#E3D3FF", "#C6EBFF"], // nền mặc định của thiết kế
  },
  {
    id: "tho", name: "Thỏ ngọt ngào", price: 50,
    image: require("../../assets/pads/pad-tho.png"),
    tile: ["#FFF0F6", "#FFC9DD"],
    bg: ["#FFC9E0", "#FFDDEB", "#FFEFD6"],
  },
  {
    id: "khung-long", name: "Khủng long dũng cảm", price: 100,
    image: require("../../assets/pads/pad-khung-long.png"),
    tile: ["#ECFCEF", "#BFF0C9"],
    bg: ["#CFF5D9", "#E4F6D2", "#C9EBFF"],
  },
  {
    id: "ky-lan", name: "Kỳ lân mơ mộng", price: 150,
    image: require("../../assets/pads/pad-ky-lan.png"),
    tile: ["#F4EFFF", "#D8CCFF"],
    bg: ["#E6D6FF", "#F6D9F2", "#D6E4FF"],
  },
  {
    id: "the-thao", name: "Thể thao năng động", price: 200,
    image: require("../../assets/pads/pad-the-thao.png"),
    tile: ["#E8F6FF", "#B6E2FF"],
    bg: ["#C6E6FF", "#D9EEFF", "#DDFBE6"],
  },
];

export const DEFAULT_SKIN = "vu-tru";
export const skinById = (id) => SKINS.find((s) => s.id === id) ?? SKINS[0];

// Trạng thái vỏ đệm của con (hồ sơ cũ chưa có trường skins → chỉ có vỏ mặc định)
export function childSkins(child) {
  const owned = new Set([DEFAULT_SKIN, ...(child?.skins?.owned ?? [])]);
  const active = owned.has(child?.skins?.active) ? child.skins.active : DEFAULT_SKIN;
  return { active, owned };
}

// Số sao còn dùng được = sao kiếm được (30 ngày gần nhất) − sao đã tiêu
export function starBalance(earned, child) {
  return Math.max(0, earned - (child?.starsSpent ?? 0));
}

// Vỏ rẻ nhất chưa mở: dùng cho dòng "Còn 14 sao để mở vỏ ..."
export function nextSkinGoal(child) {
  const { owned } = childSkins(child);
  return SKINS.filter((s) => !owned.has(s.id)).sort((a, b) => a.price - b.price)[0] ?? null;
}
