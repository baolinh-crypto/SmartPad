import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIza...",              // ← thay bằng apiKey thật
  authDomain: "smartpad-f4138.firebaseapp.com",
  projectId: "smartpad-f4138",
  storageBucket: "...",           // ← thay bằng giá trị thật
  messagingSenderId: "...",       // ← thay bằng giá trị thật
  appId: "...",                   // ← thay bằng giá trị thật
};

// Nếu Firebase đã khởi tạo rồi (do app tải lại) thì dùng lại, không tạo mới
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let authInstance;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (e) {
  // Auth đã khởi tạo từ lần chạy trước thì lấy lại
  authInstance = getAuth(app);
}

export const auth = authInstance;
export const db = getFirestore(app);