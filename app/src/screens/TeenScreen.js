import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { colors, text } from "../theme";
import { Screen, Toggle } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { updateChild } from "../data/actions";
import { dayStats, rewardStats, startOfDay, DAY_MS, formatStudy } from "../data/stats";

// Chế độ tự quản cho 12–17 tuổi (design/html/Teen.html).
// Số liệu tư thế, giờ học, sao lấy từ dữ liệu thật; đồng hồ phiên học chạy trên máy.
const SESSION_SEC = 25 * 60;     // mỗi phiên học 25 phút
const START_LEFT = 18 * 60 + 42; // còn 18:42 như thiết kế
const RING_R = 78;
const RING_LEN = 2 * Math.PI * RING_R; // chu vi vòng tròn ≈ 490

const NAV = [
  { key: "study", label: "Học", icon: "timer-outline" },
  { key: "stats", label: "Thống kê", icon: "bar-chart-outline" },
  { key: "stars", label: "Sao", icon: "star-outline" },
  { key: "me", label: "Cá nhân", icon: "person-outline" },
];

export default function TeenScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { uid, child, pad, events, now, online } = useFamily();
  const [left, setLeft] = useState(START_LEFT);
  const [running, setRunning] = useState(true);

  // Số liệu thật: hôm nay, hôm qua, tổng sao
  const today = useMemo(() => dayStats(events, pad, online, startOfDay(now), now), [events, pad, online, now]);
  const yesterday = useMemo(() => dayStats(events, pad, online, startOfDay(now) - DAY_MS, now), [events, pad, online, now]);
  const stars = useMemo(() => rewardStats(events, pad, online, childSettings(child), now).total, [events, pad, online, child, now]);
  const score = today.goodRatio != null ? Math.round(today.goodRatio * 100) : null;
  const scoreDiff = score != null && yesterday.goodRatio != null ? score - Math.round(yesterday.goodRatio * 100) : null;

  // Con tự chọn chia sẻ gì với bố mẹ (lưu trong hồ sơ con)
  const share = { weekly: child?.teenShare?.weekly ?? true, every: child?.teenShare?.every ?? false };
  const setShare = (key, v) => child && updateChild(uid, child.id, { [`teenShare.${key}`]: v }).catch(() => {});

  // Đồng hồ đếm ngược: mỗi giây trừ 1 khi đang chạy, dừng khi về 0
  const finished = left === 0;
  useEffect(() => {
    if (!running || finished) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running, finished]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  // Phần vòng còn lại tỉ lệ với thời gian còn lại
  const dashOffset = RING_LEN * (1 - left / SESSION_SEC);

  function endEarly() {
    Alert.alert("Nghỉ sớm?", "Phiên học này sẽ kết thúc.", [
      { text: "Học tiếp", style: "cancel" },
      { text: "Nghỉ", onPress: () => { setRunning(false); setLeft(0); } },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.teenBg }}>
      <StatusBar style="light" />
      <Screen bg={colors.teenBg} gap={16}>
        <View style={styles.rowBetween}>
          <View style={{ gap: 2 }}>
            <Text style={text(13, "regular", colors.teenMuted)}>Chế độ tự quản</Text>
            <Text style={text(22, "bold", colors.cream)}>Chào {child?.name ?? "bạn"}</Text>
          </View>
          <Text style={styles.stars}>★ {stars} sao</Text>
        </View>

        {/* Đồng hồ phiên học */}
        <View style={styles.timerCard}>
          <Text style={text(13, "regular", colors.teenMuted)}>Phiên học 2 / 4 · Toán</Text>
          <View style={styles.ringBox}>
            <Svg width={180} height={180} viewBox="0 0 180 180">
              <Circle cx={90} cy={90} r={RING_R} fill="none" stroke={colors.inkSoft} strokeWidth={12} />
              <Circle
                cx={90} cy={90} r={RING_R} fill="none" stroke={colors.aqua} strokeWidth={12}
                strokeLinecap="round" strokeDasharray={`${RING_LEN}`} strokeDashoffset={dashOffset}
                transform="rotate(-90 90 90)"
              />
            </Svg>
            <Text style={[text(40, "bold", colors.cream), styles.ringText]}>{mm}:{ss}</Text>
          </View>
          <View style={styles.btnRow}>
            <Pressable style={[styles.btn, { backgroundColor: colors.aqua }]} onPress={() => setRunning(!running)} disabled={left === 0}>
              <Text style={text(15, "semibold", colors.teenBg)}>{left === 0 ? "Đã xong" : running ? "Tạm dừng" : "Tiếp tục"}</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnOutline]} onPress={endEarly}>
              <Text style={text(15, "semibold", colors.cream)}>Nghỉ sớm</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.gridRow}>
          <View style={styles.tile}>
            <Text style={text(12, "regular", colors.teenMuted)}>Điểm tư thế hôm nay</Text>
            <Text style={text(26, "bold", colors.cream)}>{score != null ? `${score}%` : "—"}</Text>
            <Text style={text(11, "regular", colors.aqua)}>
              {scoreDiff == null ? "chưa có số liệu hôm qua" : scoreDiff >= 0 ? `cao hơn hôm qua ${scoreDiff} điểm` : `thấp hơn hôm qua ${-scoreDiff} điểm`}
            </Text>
          </View>
          <View style={styles.tile}>
            <Text style={text(12, "regular", colors.teenMuted)}>Đã học hôm nay</Text>
            <Text style={text(26, "bold", colors.cream)}>{formatStudy(today.studySec)}</Text>
            <Text style={text(11, "regular", colors.teenMuted)}>mục tiêu 2 giờ</Text>
          </View>
        </View>

        {/* Con tự chọn chia sẻ gì với bố mẹ */}
        <View style={styles.shareCard}>
          <Text style={text(14, "semibold", colors.cream)}>Bố mẹ thấy được gì</Text>
          <ShareRow label="Tóm tắt tuần" value={share.weekly} onChange={(v) => setShare("weekly", v)} />
          <ShareRow label="Cảnh báo từng lần ngồi sai" value={share.every} onChange={(v) => setShare("every", v)} />
        </View>
        <Text style={[text(11, "regular", colors.teenMuted), { textAlign: "center" }]}>
          Đệm vẫn rung nhắc khi điện thoại đang tắt màn hình
        </Text>
      </Screen>

      {/* Thanh tab riêng của chế độ tự quản. "Cá nhân" tạm dùng để thoát bản xem thử. */}
      <View style={[styles.nav, { paddingBottom: insets.bottom, height: 72 + insets.bottom }]}>
        {NAV.map((n) => {
          const active = n.key === "study";
          const color = active ? colors.aqua : colors.teenMuted;
          return (
            <Pressable
              key={n.key}
              style={styles.navItem}
              onPress={() => (n.key === "me" ? navigation.goBack() : null)}
            >
              <Ionicons name={n.icon} size={22} color={color} />
              <Text style={text(11, active ? "semibold" : "regular", color)}>{n.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function ShareRow({ label, value, onChange }) {
  return (
    <View style={styles.rowBetween}>
      <Text style={text(13, "regular", colors.inkText)}>{label}</Text>
      <Toggle value={value} onChange={onChange} offColor={colors.teenBorder} knobColor={colors.cream} />
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  stars: {
    ...text(13, "semibold", colors.teenStar), backgroundColor: colors.teenLine,
    paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, overflow: "hidden",
  },
  timerCard: { backgroundColor: colors.ink, borderRadius: 28, paddingVertical: 24, paddingHorizontal: 20, alignItems: "center", gap: 14 },
  ringBox: { width: 180, height: 180, alignItems: "center", justifyContent: "center" },
  ringText: { position: "absolute" },
  btnRow: { flexDirection: "row", gap: 10, alignSelf: "stretch" },
  btn: { flex: 1, padding: 13, borderRadius: 14, alignItems: "center" },
  btnOutline: { borderWidth: 1, borderColor: colors.teenBorder },
  gridRow: { flexDirection: "row", gap: 12 },
  tile: { flex: 1, backgroundColor: colors.ink, borderRadius: 18, padding: 14, gap: 4 },
  shareCard: { backgroundColor: colors.ink, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, gap: 10 },
  nav: {
    borderTopWidth: 1, borderTopColor: colors.teenLine, backgroundColor: colors.teenNav,
    flexDirection: "row", justifyContent: "space-around", alignItems: "center",
  },
  navItem: { alignItems: "center", gap: 2, minWidth: 64 },
});
