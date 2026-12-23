import { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "../theme";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { sendReminder } from "../data/actions";
import { dayStats, startOfDay, nextSession, formatStudy, timeAgo, formatClock } from "../data/stats";
import { postureInfo } from "../posture";
import { EmptyState } from "../components/ui";

function greeting(now) {
  const h = new Date(now).getHours();
  if (h < 11) return "Chào buổi sáng";
  if (h < 13) return "Chào buổi trưa";
  if (h < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { profile, child, pad, events, now, online, loading } = useFamily();
  const [sending, setSending] = useState("");

  // Thống kê hôm nay (tính lại khi có sự kiện mới hoặc đồng hồ chung nhảy)
  const today = useMemo(() => dayStats(events, pad, online, startOfDay(now), now), [events, pad, online, now]);
  // Lần ngồi lệch đang diễn ra (nếu có)
  const ongoingBad = events.find((e) => e.type === "bad_posture" && e.ongoing);

  if (loading) {
    return <View style={[styles.screen, styles.center]}><ActivityIndicator size="large" color={colors.rust} /></View>;
  }
  if (!child) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <EmptyState
          icon="person-add-outline"
          title="Chưa có hồ sơ con"
          message="Tạo hồ sơ cho con và ghép đôi với đệm SmartPad để bắt đầu theo dõi tư thế ngồi học."
          actionLabel="Bắt đầu thiết lập"
          onAction={() => navigation.navigate("Profile", { mode: "new" })}
        />
      </View>
    );
  }

  const settings = childSettings(child);
  const session = nextSession(settings.schedule, now);
  const posture = online ? pad?.current?.posture ?? "empty" : null;
  const info = posture ? postureInfo(posture) : null;
  const parentName = profile?.parentName || "bạn";
  const childTitle = child.age ? `${child.name} · ${child.age} tuổi` : child.name;
  const mode = child.group === "teen" ? "Chế độ tự quản" : "Chế độ phụ huynh đồng hành";

  // Dòng mô tả dưới tiêu đề trạng thái
  let statusTitle = "Chưa ghép đôi đệm";
  let statusDetail = "Vào Cài đặt → Ghép đôi đệm mới để kết nối.";
  if (pad && !online) {
    statusTitle = "Đệm đang tắt";
    const last = pad.lastSeen?.toMillis?.();
    statusDetail = last ? `Gửi dữ liệu lần cuối lúc ${formatClock(last)}` : "Đệm chưa kết nối lần nào";
  } else if (info) {
    statusTitle = info.title;
    if (info.bad && ongoingBad) {
      const startedMs = ongoingBad.startedAt?.toMillis?.() ?? now;
      statusDetail = ongoingBad.buzzCount > 0
        ? `Đã rung nhắc lần ${ongoingBad.buzzCount} · bắt đầu ${timeAgo(startedMs, now)}`
        : `Bắt đầu ${timeAgo(startedMs, now)} · chưa rung nhắc`;
    } else if (posture === "good") {
      const since = pad.current?.sittingSince?.toMillis?.();
      statusDetail = since ? `Đã ngồi học ${formatStudy((now - since) / 1000)}` : "Con đang ngồi rất tốt";
    } else if (posture === "empty") {
      statusDetail = session.text;
    } else {
      statusDetail = "Đệm sẽ rung nhắc nếu con ngồi lệch lâu";
    }
  }
  const titleColor = !info ? colors.inkText : info.bad ? colors.peach : posture === "good" ? colors.aqua : colors.inkText;

  async function remind() {
    if (!pad) return;
    setSending("Đang gửi…");
    try {
      await sendReminder(pad.id);
      setSending("Đã gửi ✓");
    } catch (e) {
      setSending("Lỗi: " + e.code);
    }
    setTimeout(() => setSending(""), 2500);
  }

  const todayCards = [
    [
      { label: "Thời gian ngồi học", value: formatStudy(today.studySec) },
      { label: "Lần rung nhắc", value: String(today.buzzes) },
    ],
    [
      { label: "Con tự chỉnh", value: `${today.selfCorrected} / ${today.buzzed}`, color: colors.tealDark },
      { label: "Sao thưởng hôm nay", value: `+${today.stars} sao`, color: colors.rust },
    ],
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
      {/* Đầu trang: lời chào + nút thông báo */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>{greeting(now)}, {parentName}</Text>
          <Text style={styles.childTitle}>{childTitle}</Text>
          <Text style={styles.mode}>{mode}</Text>
        </View>
        <Pressable accessibilityLabel="Thông báo" style={styles.bell} onPress={() => navigation.navigate("Alerts")}>
          <Ionicons name="notifications-outline" size={20} color={colors.ink} />
        </Pressable>
      </View>

      {/* Thẻ trạng thái hiện tại (nền tối) */}
      <View style={styles.statusCard}>
        <View style={styles.statusTop}>
          <Text style={styles.statusCaption}>Trạng thái hiện tại</Text>
          {pad && (
            <Text style={[styles.onlineBadge, !online && { color: colors.inkText }]}>
              {online ? "● Đệm đang online" : "○ Đệm offline"}
            </Text>
          )}
        </View>

        <View style={styles.statusMain}>
          <PadDiagram pressure={online ? pad?.current?.pressure : null} baseline={pad?.baseline} good={posture === "good"} />
          <View style={styles.statusText}>
            <Text style={[styles.statusTitle, { color: titleColor }]}>{statusTitle}</Text>
            <Text style={styles.statusDetail}>{statusDetail}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable style={[styles.actionBtn, styles.actionPrimary, !online && { opacity: 0.5 }]} onPress={remind} disabled={!online}>
            <Text style={[styles.actionText, { color: colors.onRust }]}>{sending || "Gửi lời nhắc"}</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, styles.actionSecondary]} onPress={() => navigation.navigate("Alerts")}>
            <Text style={[styles.actionText, { color: colors.cream }]}>Xem chi tiết</Text>
          </Pressable>
        </View>
      </View>

      {/* Số liệu hôm nay: lưới 2 cột */}
      <Text style={styles.sectionTitle}>Hôm nay</Text>
      <View style={styles.grid}>
        {todayCards.map((row, i) => (
          <View key={i} style={styles.gridRow}>
            {row.map((item) => (
              <View key={item.label} style={styles.statCard}>
                <Text style={styles.statLabel}>{item.label}</Text>
                <Text style={[styles.statValue, item.color && { color: item.color }]}>{item.value}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>

      {/* Giờ học tiếp theo */}
      <Pressable style={styles.nextCard} onPress={() => navigation.navigate("Settings")}>
        <Ionicons name="time-outline" size={22} color={colors.rust} />
        <View style={styles.nextText}>
          <Text style={styles.nextTitle}>{session.text}</Text>
          <Text style={styles.nextNote}>Sẽ báo nếu con chưa ngồi vào bàn sau {settings.schedule.lateAlertMin} phút</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

// Sơ đồ đệm nhìn từ trên (96×96). Mỗi góc là một chấm: lực càng lớn chấm càng to.
// Chấm cam = góc đang dồn nhiều lực, chấm xanh = ít lực. Chấm trắng = trọng tâm hiện tại,
// vòng nét đứt = trọng tâm lúc lấy mốc (ngồi cân bằng).
function PadDiagram({ pressure, baseline, good }) {
  const corners = [
    { key: "fl", cx: 22, cy: 22 },
    { key: "fr", cx: 74, cy: 22 },
    { key: "bl", cx: 22, cy: 74 },
    { key: "br", cx: 74, cy: 74 },
  ];
  const total = pressure ? pressure.fl + pressure.fr + pressure.bl + pressure.br : 0;
  const center = (p) => {
    const t = p.fl + p.fr + p.bl + p.br || 1;
    return { x: 22 + ((p.fr + p.br) / t) * 52, y: 22 + ((p.bl + p.br) / t) * 52 };
  };
  const ring = baseline ? center(baseline) : { x: 48, y: 48 };

  return (
    <View style={styles.pad}>
      <View style={styles.padSurface} />
      {corners.map((c) => {
        const share = total > 20 ? pressure[c.key] / total : 0;
        const r = total > 20 ? Math.max(4, Math.min(13, share * 32)) : 4;
        const color = total <= 20 ? colors.sage : good ? colors.aqua : share > 0.27 ? colors.rustSoft : colors.sage;
        return <Dot key={c.key} cx={c.cx} cy={c.cy} r={r} color={color} />;
      })}
      {total > 20 && (() => {
        const c = center(pressure);
        return <Dot cx={c.x} cy={c.y} r={6} color={colors.cream} />;
      })()}
      <View style={[styles.dot, styles.centerRing, { left: ring.x - 3.75, top: ring.y - 3.75 }]} />
    </View>
  );
}

// Chấm tròn đặt theo tâm (cx, cy) và bán kính r, giống <circle> trong SVG
function Dot({ cx, cy, r, color }) {
  return <View style={[styles.dot, { left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { justifyContent: "center", alignItems: "center" },
  content: { paddingHorizontal: 20, paddingBottom: 24, gap: 16 },

  // Đầu trang
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerText: { gap: 2, flex: 1 },
  greeting: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  childTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  mode: { fontFamily: fonts.semibold, fontSize: 12, color: colors.tealDark },
  bell: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },

  // Thẻ trạng thái
  statusCard: { backgroundColor: colors.ink, borderRadius: 24, padding: 20, gap: 14 },
  statusTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusCaption: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkText },
  onlineBadge: {
    fontFamily: fonts.semibold, fontSize: 12, color: colors.mint, backgroundColor: colors.inkSoft,
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, overflow: "hidden",
  },
  statusMain: { flexDirection: "row", alignItems: "center", gap: 16 },
  statusText: { flex: 1, gap: 4 },
  statusTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.peach },
  statusDetail: { fontFamily: fonts.regular, fontSize: 14, color: colors.inkText },
  actions: { flexDirection: "row", gap: 10 },
  actionBtn: { flex: 1, padding: 12, borderRadius: 14, alignItems: "center" },
  actionPrimary: { backgroundColor: colors.rust },
  actionSecondary: { backgroundColor: colors.inkSoft },
  actionText: { fontFamily: fonts.semibold, fontSize: 14 },

  // Sơ đồ đệm
  pad: { width: 96, height: 96 },
  padSurface: { position: "absolute", left: 6, top: 6, width: 84, height: 84, borderRadius: 22, backgroundColor: colors.inkSoft },
  dot: { position: "absolute" },
  centerRing: { width: 7.5, height: 7.5, borderRadius: 3.75, borderWidth: 1.5, borderColor: colors.cream, borderStyle: "dashed" },

  // Hôm nay
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  grid: { gap: 12 },
  gridRow: { flexDirection: "row", gap: 12 },
  statCard: {
    flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: 18, padding: 14, gap: 4,
  },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  statValue: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },

  // Giờ học tiếp theo
  nextCard: {
    backgroundColor: colors.sand, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  nextText: { flex: 1, gap: 2 },
  nextTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  nextNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
});
