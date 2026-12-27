// Cảnh báo — design/v2/html/V2Alerts.html
import { Fragment, useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, text } from "../theme";
import { Screen, Card, GradientTitle, FilterChip, Sphere, DottedLine, Art, EmptyState } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { startOfDay, formatClock, startedOnTime, DAY_MS, DAY_LABELS } from "../data/stats";
import { childSettings } from "../data/defaults";
import { postureInfo, formatDuration } from "../posture";

const FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "posture", label: "Ngồi lệch" },
  { key: "long", label: "Ngồi lâu" },
  { key: "session", label: "Giờ học" },
];
const FREE_DAYS = 7; // gói Basic xem 7 ngày, Premium xem 30 ngày
const DECOS = [
  ["deco-cloud", 250, -10, 120],
  ["deco-sparkle", 220, 28, 24],
  ["deco-heart", 340, 700, 38, 14],
  ["deco-flower", -12, 696, 48, -12],
];

const ms = (ts) => ts?.toMillis?.() ?? null;

// Đổi một sự kiện Firestore thành một dòng hiển thị (tone = màu quả cầu). Trả về null nếu không cần hiện.
function toRow(e, schedule) {
  if (e.type === "bad_posture") {
    if (!e.buzzCount) return null; // lệch ngắn, đệm chưa phải rung → không báo
    const name = postureInfo(e.posture).short;
    let tone = "pink";
    let note = e.ongoing ? "Con chưa tự chỉnh" : "Đã chỉnh lại sau khi rung";
    let noteColor = colors.muted;
    if (e.parentNotified && e.ongoing) {
      tone = "red";
      note = "Đã báo bố mẹ · chưa chỉnh";
    } else if (e.selfCorrected) {
      tone = "green";
      note = `Con tự chỉnh sau ${formatDuration(e.correctedAfterSec ?? 0)}`;
      noteColor = colors.greenText;
    } else if (e.parentNotified) {
      tone = "red";
      note = `Đã báo bố mẹ · lệch ${formatDuration(e.durationSec ?? 0)}`;
    }
    return { id: e.id, type: "posture", time: ms(e.startedAt), tone, title: `${e.buzzCount === 2 ? "Rung lần 1 và 2" : `Rung lần ${e.buzzCount}`} · ${name}`, note, noteColor };
  }
  if (e.type === "break") {
    return { id: e.id, type: "long", time: ms(e.startedAt), tone: "cyan", title: "Nhắc nghỉ giải lao", note: `Đã ngồi liên tục ${e.sittingMin} phút` };
  }
  if (e.type === "session_start") {
    return { id: e.id, type: "session", time: ms(e.startedAt), tone: "yellow", title: "Bắt đầu phiên học", note: startedOnTime(ms(e.startedAt), schedule) ? "Con vào bàn đúng giờ" : "Con đã ngồi vào bàn" };
  }
  if (e.type === "session_end") {
    // Phiên kết thúc: hiện ở thời điểm kết thúc (startedAt của session_end là lúc bắt đầu phiên)
    return { id: e.id, type: "session", time: ms(e.endedAt) ?? ms(e.startedAt), tone: "purple", title: "Kết thúc phiên học", note: `Học ${formatDuration(e.durationSec ?? 0)}` };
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
  const schedule = useMemo(() => childSettings(child).schedule, [child]);
  const today = startOfDay(now);

  // Các dòng sự kiện, gom theo ngày
  const groups = useMemo(() => {
    const limit = premium ? 0 : today - (FREE_DAYS - 1) * DAY_MS;
    const rows = events
      .map((e) => toRow(e, schedule))
      .filter((r) => r && r.time && r.time >= limit && (filter === "all" || r.type === filter))
      .sort((a, b) => b.time - a.time);
    const map = new Map();
    for (const r of rows) {
      const day = startOfDay(r.time);
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(r);
    }
    return [...map.entries()];
  }, [events, filter, premium, today, schedule]);

  // Thông báo đẩy gần nhất: lần ngồi lệch mà đệm đã phải báo phụ huynh
  const push = events.find((e) => e.type === "bad_posture" && e.parentNotified);

  if (!child) {
    return (
      <Screen decos={DECOS}>
        <GradientTitle>Cảnh báo</GradientTitle>
        <EmptyState title="Chưa có cảnh báo" message="Tạo hồ sơ con và ghép đôi đệm để nhận cảnh báo." actionLabel="Bắt đầu thiết lập" onAction={() => navigation.navigate("Profile", { mode: "new" })} />
      </Screen>
    );
  }

  return (
    <Screen decos={DECOS}>
      <GradientTitle>Cảnh báo</GradientTitle>

      {/* Thẻ thông báo đẩy mới nhất */}
      {push && (
        <Card colors={["#FFFFFF", "#FFEFF3"]} style={styles.push}>
          <LinearGradient colors={["#FF8D9C", "#E83A52"]} style={styles.bell}>
            <Ionicons name="notifications-outline" size={26} color="#FFFFFF" />
          </LinearGradient>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={text(12, "bold", colors.coral)}>THÔNG BÁO ĐẨY · {formatClock(ms(push.notifiedAt) ?? ms(push.buzz3At) ?? ms(push.buzz2At) ?? ms(push.startedAt))}</Text>
            <Text style={[text(16, "bold"), { lineHeight: 20 }]}>
              {child.name} {push.ongoing ? "vẫn" : "đã"} ngồi {postureInfo(push.posture).short} sau {push.buzzCount} lần nhắc
            </Text>
            <Text style={text(13, "medium", colors.muted)}>
              {push.ongoing
                ? `Đệm đã rung nhắc ${push.buzzCount} lần mà con chưa chỉnh. Bố mẹ nhắc con ngồi lại hoặc nghỉ một chút nhé.`
                : `Con đã chỉnh lại sau ${formatDuration(push.durationSec ?? 0)} ngồi lệch.`}
            </Text>
          </View>
        </Card>
      )}

      {/* Nút lọc */}
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <FilterChip key={f.key} label={f.label} active={f.key === filter} onPress={() => setFilter(f.key)} />
        ))}
      </View>

      {groups.length === 0 && (
        <Card>
          <Text style={text(14, "medium", colors.muted)}>Chưa có sự kiện nào. Khi đệm hoạt động, cảnh báo sẽ hiện ở đây.</Text>
        </Card>
      )}

      {groups.map(([day, rows]) => (
        <View key={day} style={{ gap: 10 }}>
          <Text style={text(13, "bold", colors.muted)}>{dayTitle(day, today)}</Text>
          <Card style={{ padding: 0 }}>
            {rows.map((r, i) => (
              <Fragment key={r.id}>
                {i > 0 && <View style={{ paddingHorizontal: 14 }}><DottedLine /></View>}
                <View style={styles.item}>
                  <Sphere size={34} tone={r.tone} />
                  <View style={{ flex: 1 }}>
                    <Text style={text(15, "bold")}>{r.title}</Text>
                    <Text style={text(13, "medium", r.noteColor ?? colors.muted)}>{r.note}</Text>
                  </View>
                  <Text style={text(13, "semibold", colors.muted)}>{formatClock(r.time)}</Text>
                </View>
              </Fragment>
            ))}
          </Card>
        </View>
      ))}

      {/* Mời xem báo cáo AI (giao diện Premium) */}
      {!premium && (
        <Pressable
          onPress={() => navigation.navigate("PremiumIntro")}
          accessibilityRole="button"
          style={({ pressed }) => [styles.premiumWrap, pressed && { transform: [{ translateY: 3 }] }]}
        >
          <LinearGradient colors={["#FFE68A", "#FFC72C", "#F7B200"]} locations={[0, 0.55, 1]} style={styles.premium}>
            <Art name="deco-sparkle" size={26} />
            <Text style={[text(15, "bold"), { flex: 1, marginLeft: 8 }]}>Xem báo cáo AI của tuần</Text>
            <Text style={text(15, "bold")}>Premium →</Text>
          </LinearGradient>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  push: { flexDirection: "row", gap: 12, padding: 14 },
  bell: {
    width: 50, height: 50, borderRadius: 18, alignItems: "center", justifyContent: "center",
    boxShadow: "inset 0px 3px 0px rgba(255,255,255,0.45), 0px 4px 0px #B9283D",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, paddingHorizontal: 14 },
  premiumWrap: { borderRadius: 20, boxShadow: "0px 5px 0px #D49400, 0px 10px 18px rgba(212,148,0,0.3)", marginBottom: 5 },
  premium: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16, borderRadius: 20 },
});
