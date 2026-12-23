import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Cấu hình Vite: dùng plugin React (JSX, tải lại nhanh khi sửa code)
export default defineConfig({
  plugins: [react()],
  // Thư viện Firebase khá nặng (~850 kB chưa nén) nên nâng ngưỡng cảnh báo kích thước file
  build: { chunkSizeWarningLimit: 1000 },
});
