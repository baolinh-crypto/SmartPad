// Gom các file SVG trong design/v2/assets thành chuỗi trong src/art/svgs.js
// (React Native không đọc file .svg trực tiếp; SvgXml vẽ từ chuỗi).
// Chạy lại khi thiết kế thêm hình mới:  node scripts/build-art.mjs
import { readdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";

const SRC = "../design/v2/assets";
const files = readdirSync(SRC).filter((f) => /^(mascot|deco)-.*\.svg$/.test(f)).sort();
const lines = files.map((f) => {
  const key = f.replace(/\.svg$/, "");
  // Thêm tên file vào trước mỗi id (gradient) để các hình không dùng nhầm gradient của nhau
  const xml = readFileSync(`${SRC}/${f}`, "utf8")
    .replace(/\s+/g, " ")
    .replace(/id="([^"]+)"/g, `id="${key}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${key}-$1)`)
    .trim();
  return `  "${key}": ${JSON.stringify(xml)},`;
});
writeFileSync(
  "src/art/svgs.js",
  `// File tự sinh bởi scripts/build-art.mjs. Đừng sửa tay.\nexport const SVGS = {\n${lines.join("\n")}\n};\n`,
);
for (const f of readdirSync(SRC).filter((f) => /^pad-.*\.png$/.test(f))) copyFileSync(`${SRC}/${f}`, `assets/pads/${f}`);
console.log(`${files.length} SVG, đã chép ảnh vỏ đệm`);
