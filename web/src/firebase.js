import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Giá trị lấy từ file web/.env. Vite chỉ đưa vào trình duyệt các biến có tiền tố VITE_.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey) {
  // Báo lỗi rõ ràng nếu quên tạo file .env (xem .env.example)
  throw new Error("Thiếu cấu hình Firebase: tạo file web/.env theo mẫu .env.example rồi chạy lại 'npm run dev'.");
}

// Khởi tạo Firebase đúng một lần cho cả website
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app); // trên web, Auth tự lưu đăng nhập vào trình duyệt
export const db = getFirestore(app);
