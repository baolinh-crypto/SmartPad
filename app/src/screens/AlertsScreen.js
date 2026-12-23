import { useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, text } from "../theme";
import { Screen, EmptyState } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { startOfDay, formatClock, DAY_MS, DAY_LABELS } from "../data/stats";
import { postureInfo, formatDuration } from "../posture";

const FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "posture", label: "Ngồi lệch" },
  { key: "long", label: "Ngồi lâu" },
  { key: "session", label: "Giờ học" },
];
const FREE_DAYS = 7; // gói Basic xem 7 ngày, Premium xem 30 ngày

const ms = (ts) => ts?.toMillis?.() ?? null;

// Đổi một sự kiện Firestore thành một dòng hiển thị. Trả về null nếu không cần hiện.
function toRow(e) {
  if (e.type === "bad_posture") {
    if (!e.buzzCount) return null; // lệch ngắn, đệm chưa phải rung → không báo
    const name = postureInfo(e.posture).short;
    let dot = colors.rustSoft;
    let note = "Đã rung nhắc · chưa chỉnh";
    let noteColor = colors.muted;
    if (e.ongoing && e.parentNotified) {
      dot = colors.rust;
      note = "Đã báo phụ huynh · chưa chỉnh";
    } else if (e.selfCorrected) {
      dot = colors.teal;
      note = `Con tự chỉnh sau ${formatDuration(e.correctedAfterSec ?? 0)} ✓`;
      noteColor = colors.tealDark;
    } else if (!e.ongoing && e.parentNotified) {
      note = `Đã chỉnh sau khi báo phụ huynh · lệch ${formatDuration(e.durationSec ?? 0)}`;
    }
    return { id: e.id, type: "posture", time: ms(e.startedAt), dot, title: `Rung lần ${e.buzzCount} · ${name}`, note, noteColor };
  }
  if (e.type === "break") {
    return { id: e.id, type: "long", time: ms(e.startedAt), dot: colors.slate, title: "Nhắc nghỉ giải lao", note: `Đã ngồi liên tục ${e.sittingMin} phút` };
  }
  if (e.type === "session_start") {
    return { id: e.id, type: "session", time: ms(e.startedAt), dot: colors.faint, title: "Bắt đầu phiên học", note: "Con đã ngồi vào bàn" };
  }
  if (e.type === "session_end") {
    // Phiên kết thúc: hiện ở thời điểm kết thúc (startedAt của session_end là lúc bắt đầu phiên)
    return { id: e.id, type: "session", time: ms(e.endedAt) ?? ms(e.startedAt), dot: colors.faint, title: "Kết thúc phiên học", note: `Học ${formatDuration(e.durationSec ?? 0)}` };
  }
  return null;
}

function dayTitle(dayStart, today) {
  if (dayStart === today) return "HÔM NAY";
  if (dayStart === today - DAY_MS) return "HÔM QUA";
  const d = new Date(dayStart);
  const label = DAY_LABELS[d.getDay()] === "CN" ? "CHỦ NHẬT" : `THỨ ${DAY_LABELS[d.getDay()].slice(1)}`;
  return `${label}, ${d.getDate()}/${d.getMonth() + 1}`;
}

export default function AlertsScreen({ navigation }) {
  const { profile, child, events, now } = useFamily();
  const [filter, setFilter] = useState("all");
  const premium = profile?.plan === "premium_trial" || profile?.plan === "premium";
  const today = startOfDay(now);

  // Các dòng sự kiện, gom theo ngày
  const groups = useMemo(() => {
    const limit = premium ? 0 : today - (FREE_DAYS - 1) * DAY_MS;
    const rows = events
      .map(toRow)
      .filter((r) => r && r.time && r.time >= limit && (filter === "all" || r.type === filter))
      .sort((a, b) => b.time - a.time);
    const map = new Map();
    for (const r of rows) {
      const day = startOfDay(r.time);
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(r);
    }
    return [...map.entries()];
  }, [events, filter, premium, today]);

  // Thông báo đẩy gần nhất: lần ngồi lệch mà đệm đã phải báo phụ huynh
  const push = events.find((e) => e.type === "bad_posture" && e.parentNotified);

  if (!child) {
    return (
      <Screen>
        <Text style={text(22, "bold")}>Cảnh báo</Text>
        <EmptyState icon="notifications-off-outline" title="Chưa có cảnh báo" message="Tạo hồ sơ con và ghép đôi đệm để nhận cảnh báo." actionLabel="Bắt đầu thiết lập" onAction={() => navigation.navigate("Profile", { mode: "new" })} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={text(22, "bold")}>Cảnh báo</Text>

      {/* Thẻ thông báo đẩy mới nhất */}
      {push && (
        <View style={styles.push}>
          <View style={styles.pushIcon}>
            <Ionicons name="warning-outline" size={20} color={colors.onRust} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <View style={styles.rowBetween}>
              <Text style={text(12, "semibold", colors.rustDark)}>SmartPad · Thông báo đẩy</Text>
              <Text style={text(12, "regular", colors.faint)}>{formatClock(ms(push.notifiedAt) ?? ms(push.startedAt))}</Text>
            </View>
            <Text style={text(14, "semibold")}>
              {child.name} {push.ongoing ? "vẫn" : "đã"} ngồi {postureInfo(push.posture).short} sau lần nhắc đầu
            </Text>
            <Text style={text(13, "regular", colors.body)}>
              {push.ongoing
                ? "Đệm đã rung lần 2. Bạn có muốn xem con cần kê lại điện thoại hay nghỉ một chút?"
                : `Con đã chỉnh lại sau ${formatDuration(push.durationSec ?? 0)} ngồi lệch.`}
            </Text>
          </View>
        </View>
      )}

      {/* Chip lọc */}
      <View style={styles.chips}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, active ? styles.chipOn : styles.chipOff]}>
              <Text style={text(13, active ? "semibold" : "regular", active ? colors.cream : colors.ink)}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {groups.length === 0 && (
        <View style={styles.list}>
          <Text style={[text(13, "regular", colors.muted), { padding: 14 }]}>Chưa có sự kiện nào. Khi đệm hoạt động, cảnh báo sẽ hiện ở đây.</Text>
        </View>
      )}

      {groups.map(([day, rows]) => (
        <View key={day} style={{ gap: 14 }}>
          <Text style={text(13, "semibold", colors.muted)}>{dayTitle(day, today)}</Text>
          <View style={styles.list}>
            {rows.map((r, i) => (
              <View key={r.id} style={[styles.item, i < rows.length - 1 && styles.itemDivider]}>
                <View style={[styles.dot, { backgroundColor: r.dot }]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={text(14, "semibold")}>{r.title}</Text>
                  <Text style={text(12, "regular", r.noteColor ?? colors.muted)}>{r.note}</Text>
                </View>
                <Text style={text(12, "regular", colors.faint)}>{formatClock(r.time)}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}

      {/* Gợi ý nâng cấp (gói Basic) */}
      {!premium && (
        <Pressable style={styles.premium} onPress={() => Alert.alert("Premium", "Gói Premium xem được lịch sử 30 ngày. Liên hệ nhóm SmartPad để dùng thử.")}>
          <Text style={text(13, "regular", colors.rustDeep)}>Xem lịch sử quá 7 ngày</Text>
          <Text style={text(13, "bold", colors.rustDark)}>Premium →</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },
  push: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 20,
    padding: 14, flexDirection: "row", gap: 12,
    // Bóng đổ: box-shadow 0 8px 24px rgba(31,58,68,0.10)
    shadowColor: colors.ink, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4,
  },
  pushIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.rust, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
  chipOn: { backgroundColor: colors.ink, borderWidth: 1, borderColor: colors.ink },
  chipOff: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  list: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 18 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  itemDivider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  dot: { width: 10, height: 10, borderRadius: 5 },
  premium: {
    backgroundColor: colors.blush, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10,
  },
});
