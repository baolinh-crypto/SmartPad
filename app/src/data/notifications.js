// Thông báo cho phụ huynh khi đệm phải báo bố mẹ (rung lần 3 theo gói Basic mà con vẫn ngồi sai).
//
// Có 2 cách, tùy app đang chạy ở đâu:
//  - Bản build riêng (development build / bản phát hành): lấy "push token" lưu vào users/{uid}.pushTokens.
//    Cloud Function (thư mục functions/) đọc token đó để gửi thông báo đẩy thật, kể cả khi app đã tắt.
//  - Expo Go: từ SDK 53, Expo Go trên Android KHÔNG nhận được thông báo đẩy từ xa. Khi đó app tự hiện
//    thông báo cục bộ lúc thấy sự kiện mới (chỉ chạy khi app đang mở hoặc vừa chạy nền).
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { arrayUnion } from "firebase/firestore";
import { updateProfile } from "./actions";
import { childSettings } from "./defaults";
import { postureInfo } from "../posture";

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const RECENT_MS = 5 * 60 * 1000; // chỉ báo sự kiện xảy ra trong 5 phút gần đây

// Khi app đang mở mà có thông báo: vẫn hiện banner
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Giờ yên lặng 21:30–6:30
function inQuietHours(t) {
  const d = new Date(t);
  const minute = d.getHours() * 60 + d.getMinutes();
  return minute >= 21 * 60 + 30 || minute < 6 * 60 + 30;
}

// Xin quyền + (nếu không phải Expo Go) lưu push token. Trả về true nếu đã có push token.
async function setupNotifications(uid) {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("alerts", {
      name: "Cảnh báo tư thế",
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted" || isExpoGo) return false;

  // projectId của Expo (có sau khi chạy `npx eas-cli@latest init`); chưa có thì bỏ qua
  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) return false;
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await updateProfile(uid, { pushTokens: arrayUnion(token) });
  return true;
}

// Dùng trong FamilyProvider: theo dõi sự kiện và báo phụ huynh khi cần
export function useParentAlerts(uid, child, events) {
  const hasPush = useRef(false);
  const seen = useRef(null); // id các sự kiện đã xử lý

  useEffect(() => {
    setupNotifications(uid)
      .then((ok) => { hasPush.current = ok; })
      .catch((e) => console.log("Không bật được thông báo:", e.message));
  }, [uid]);

  useEffect(() => {
    const alerts = events.filter((e) => e.type === "bad_posture" && e.parentNotified);
    // Lần đầu tải: coi mọi sự kiện cũ là đã xem, không báo lại
    if (seen.current === null) {
      if (events.length) seen.current = new Set(alerts.map((e) => e.id));
      return;
    }
    const settings = childSettings(child);
    for (const e of alerts) {
      if (seen.current.has(e.id)) continue;
      seen.current.add(e.id);
      const at = e.buzz3At?.toMillis?.() ?? e.buzz2At?.toMillis?.() ?? e.startedAt?.toMillis?.() ?? 0;
      // Có push thật thì Cloud Function đã gửi rồi; tắt "Báo khi đệm đã nhắc 3 lần" hoặc đang giờ yên lặng thì thôi
      if (hasPush.current || !settings.notify.secondBuzz || Date.now() - at > RECENT_MS) continue;
      if (settings.notify.quiet && inQuietHours(at)) continue;
      Notifications.scheduleNotificationAsync({
        content: {
          title: `${child?.name ?? "Con"} vẫn ngồi ${postureInfo(e.posture).short} sau ${e.buzzCount ?? 3} lần nhắc`,
          body: `Đệm đã rung nhắc ${e.buzzCount ?? 3} lần mà con chưa chỉnh. Bố mẹ nhắc con ngồi lại hoặc nghỉ một chút nhé.`,
          data: { eventId: e.id },
        },
        trigger: null, // hiện ngay
      }).catch((err) => console.log("Lỗi hiện thông báo:", err.message));
    }
  }, [events, child]);
}
