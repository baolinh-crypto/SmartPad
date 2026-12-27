// Trang chủ — design/v2/html/V2Home.html
import { useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Rect, Circle, Ellipse, Path, G } from "react-native-svg";
import { colors, text, display, shadows } from "../theme";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { sendReminder } from "../data/actions";
import { dayStats, rewardStats, goodStretchMin, startOfDay, nextSession, formatStudy, timeAgo, formatClock } from "../data/stats";
import { starBalance } from "../data/skins";
import { postureInfo } from "../posture";
import { Screen, Card, PurpleCard, CandyButton, Art, Avatar, StatChip, ProgressBar, EmptyState, useSvgId } from "../components/ui";

const XP_PER_STAR = 10;   // 1 sao = 10 XP
const XP_PER_LEVEL = 200; // 200 XP lên 1 cấp
const MISSION_MIN = 30;   // nhiệm vụ: ngồi thẳng 30 phút liền

const DECOS = [
  ["deco-cloud", 300, -34, 96],
  ["deco-bubble", 360, 150, 22],
  ["deco-flower", -14, 300, 40, -10],
  ["deco-sparkle", 360, 380, 20],
  ["deco-star", 344, 452, 30, 18],
];

// Nhãn nhỏ phía trên tiêu đề trạng thái
const TAGS = {
  bad: { bg: colors.coralSoft, color: colors.coral },
  good: { bg: colors.greenSoft, color: colors.greenText },
  idle: { bg: "#E3F3FF", color: "#1689C4" },
  off: { bg: "#EEEAF8", color: colors.muted },
};

export default function HomeScreen({ navigation }) {
  const { child, pad, events, now, online, loading } = useFamily();
  const [sending, setSending] = useState("");

  const settings = useMemo(() => childSettings(child), [child]);
  const today = useMemo(() => dayStats(events, pad, online, startOfDay(now), now), [events, pad, online, now]);
  const rewards = useMemo(() => rewardStats(events, pad, online, settings, now), [events, pad, online, settings, now]);
  const stretch = useMemo(() => goodStretchMin(events, pad, online, now), [events, pad, online, now]);

  if (loading) {
    return (
      <Screen scroll={false} style={{ justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={colors.purple} />
      </Screen>
    );
  }
  if (!child) {
    return (
      <Screen decos={DECOS}>
        <EmptyState
          title="Chưa có hồ sơ con"
          message="Tạo hồ sơ cho con và ghép đôi với đệm SmartPad để bắt đầu theo dõi tư thế ngồi học."
          actionLabel="Bắt đầu thiết lập"
          onAction={() => navigation.navigate("Profile", { mode: "new" })}
        />
      </Screen>
    );
  }

  // Cấp độ & XP tính từ số sao kiếm được
  const xp = rewards.total * XP_PER_STAR;
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const xpInLevel = xp % XP_PER_LEVEL;
  const stars = starBalance(rewards.total, child);

  // Trạng thái hiện tại
  const ongoingBad = events.find((e) => e.type === "bad_posture" && e.ongoing);
  const posture = online ? pad?.current?.posture ?? "empty" : null;
  const info = posture ? postureInfo(posture) : null;
  const since = pad?.current?.sittingSince?.toMillis?.();

  let tag = { label: "CHƯA GHÉP ĐỆM", tone: "off" };
  let title = "Chưa ghép đôi đệm";
  let detail = "Vào Cài đặt → Thêm con / ghép đệm mới để kết nối.";
  if (pad && !online) {
    tag = { label: "ĐỆM OFFLINE", tone: "off" };
    title = "Đệm đang tắt";
    const last = pad.lastSeen?.toMillis?.();
    detail = last ? `Gửi dữ liệu lần cuối lúc ${formatClock(last)}` : "Đệm chưa kết nối lần nào";
  } else if (info) {
    title = info.title;
    if (posture === "empty") {
      tag = { label: "CHƯA NGỒI", tone: "idle" };
      detail = nextSession(settings.schedule, now).text;
    } else {
      const min = since ? Math.floor((now - since) / 60000) : 0;
      tag = { label: `ĐANG HỌC · ${min} PHÚT`, tone: info.bad ? "bad" : "good" };
      if (info.bad && ongoingBad) {
        const startedMs = ongoingBad.startedAt?.toMillis?.() ?? now;
        detail = ongoingBad.buzzCount > 0
          ? `Đệm đã rung nhắc lần ${ongoingBad.buzzCount} · ${timeAgo(startedMs, now)}`
          : `Bắt đầu ${timeAgo(startedMs, now)} · chưa rung nhắc`;
      } else if (posture === "good") {
        detail = since ? `Đã ngồi học ${formatStudy((now - since) / 1000)}` : "Con đang ngồi rất tốt";
      } else {
        detail = "Đệm sẽ rung nhắc nếu con ngồi lệch lâu";
      }
    }
  }
  const tagStyle = TAGS[tag.tone];
  const titleColor = info?.bad ? colors.coral : posture === "good" ? colors.greenText : colors.ink;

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

  const tiles = [
    { label: "Thời gian ngồi học", value: formatStudy(today.studySec), grad: ["#E3F8FF", "#B9E9FF"], art: "deco-bubble" },
    { label: "Lần rung nhắc", value: String(today.buzzes), grad: ["#FFF0E2", "#FFD2B0"], art: "deco-heart" },
    { label: "Con tự chỉnh", value: `${today.selfCorrected} / ${today.buzzed}`, color: colors.greenText, grad: ["#E8FBEF", "#BDEFCD"], art: "deco-leaf" },
    { label: "Sao hôm nay", value: `+${today.stars} sao`, grad: ["#FFF8DA", "#FFE58F"], art: "deco-star" },
  ];
  const mission = Math.min(stretch, MISSION_MIN);

  return (
    <Screen decos={DECOS}>
      {/* Đầu trang: mascot + tên + cấp độ */}
      <View style={styles.header}>
        <Avatar size={62} />
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={display(23)} numberOfLines={1}>{child.name} · Cấp {level}</Text>
          <ProgressBar percent={(xpInLevel / XP_PER_LEVEL) * 100} height={14} tone="green" />
          <Text style={text(12, "semibold", colors.muted)}>{xpInLevel} / {XP_PER_LEVEL} XP tới cấp {level + 1}</Text>
        </View>
        {/* Nút vương miện → giao diện Premium */}
        <Pressable onPress={() => navigation.navigate("PremiumIntro")} accessibilityRole="button" accessibilityLabel="Nâng cấp Premium">
          {({ pressed }) => (
            <LinearGradient colors={["#FFF3B8", "#FFC72C"]} style={[styles.crown, pressed && { transform: [{ translateY: 3 }], boxShadow: "0px 2px 0px #D49400" }]}>
              <Art name="deco-crown" size={34} />
            </LinearGradient>
          )}
        </Pressable>
      </View>

      <View style={styles.chips}>
        <StatChip icon={<Art name="deco-star" size={24} />} label={`${stars} sao`} tint="#FFF5D1" />
        <StatChip icon={<Art name="deco-flame" size={24} />} label={`${rewards.streak} ngày`} tint="#FFE9DA" />
        <StatChip
          icon={<View style={[styles.onlineDot, !online && { backgroundColor: "#B8B2CF", boxShadow: "0px 0px 0px 3px #ECE8F6" }]} />}
          label={online ? "Online" : "Offline"}
          tint={online ? "#E3F8EA" : "#F1EEF8"}
        />
      </View>

      {/* Thẻ trạng thái */}
      <Card style={{ gap: 12 }}>
        <View style={styles.statusRow}>
          <PadArt pressure={online ? pad?.current?.pressure : null} posture={posture} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.tag, text(12, "bold", tagStyle.color), { backgroundColor: tagStyle.bg }]}>{tag.label}</Text>
            <Text style={[display(26, titleColor), { lineHeight: 28 }]}>{title}</Text>
            <Text style={text(14, "medium", colors.muted)}>{detail}</Text>
          </View>
        </View>
        <View style={styles.actions}>
          <CandyButton title={sending || "Gửi lời nhắc"} onPress={remind} disabled={!online} height={48} fontSize={17} style={{ flex: 1 }} />
          <CandyButton title="Chi tiết" variant="white" onPress={() => navigation.navigate("Alerts")} height={48} fontSize={17} style={{ flex: 1 }} />
        </View>
      </Card>

      <Text style={display(20)}>Hôm nay</Text>
      <View style={styles.grid}>
        {tiles.map((t) => (
          <View key={t.label} style={styles.tileShadow}>
            <LinearGradient colors={t.grad} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.tile}>
              <Art name={t.art} size={42} rotate={12} style={styles.tileArt} />
              <Text style={[text(13, "semibold"), { maxWidth: 110 }]}>{t.label}</Text>
              <Text style={display(28, t.color ?? colors.ink)}>{t.value}</Text>
            </LinearGradient>
          </View>
        ))}
      </View>

      {/* Nhiệm vụ: ngồi thẳng 30 phút liền */}
      <PurpleCard style={styles.mission}>
        <Art name="deco-gift" size={40} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={text(14, "bold", "#FFFFFF")}>Nhiệm vụ: ngồi thẳng {MISSION_MIN} phút liền</Text>
          <ProgressBar percent={(mission / MISSION_MIN) * 100} tone="yellow" track="rgba(255,255,255,0.35)" />
        </View>
        <Text style={display(20, "#FFFFFF")}>{mission >= MISSION_MIN ? "Xong!" : `${mission}/${MISSION_MIN}′`}</Text>
      </PurpleCard>
    </Screen>
  );
}

// Bản đồ lực 112×112: mỗi góc một quả cầu, lực càng lớn cầu càng to.
// Đỏ = góc đang dồn nhiều lực khi ngồi lệch, xanh = bình thường, xám = không có dữ liệu. Mũi tên chỉ hướng lệch.
const CORNERS = [
  { key: "fl", cx: 32, cy: 30 },
  { key: "fr", cx: 80, cy: 30 },
  { key: "bl", cx: 32, cy: 76 },
  { key: "br", cx: 80, cy: 76 },
];
const ARROWS = {
  lean_left: "M68 53 H46 M54 45 l-8 8 8 8",
  lean_right: "M44 53 H66 M58 45 l8 8 -8 8",
  lean_forward: "M56 64 V42 M48 50 l8 -8 8 8",
  lean_back: "M56 42 V64 M48 56 l8 8 8 -8",
};

function PadArt({ pressure, posture }) {
  const total = pressure ? pressure.fl + pressure.fr + pressure.bl + pressure.br : 0;
  const has = total > 20;
  const bad = postureInfo(posture).bad;
  const id = useSvgId("pad"); // tên gradient riêng cho hình này
  return (
    <Svg width={112} height={112} viewBox="0 0 112 112" accessibilityLabel="Bản đồ lực bốn góc đệm">
      <Defs>
        <RadialGradient id={`${id}pad`} cx="40%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#FFE7C2" />
        </RadialGradient>
        <RadialGradient id={`${id}hot`} cx="35%" cy="30%" r="70%">
          <Stop offset="0" stopColor="#FFC2CB" />
          <Stop offset="0.6" stopColor="#FF5C70" />
          <Stop offset="1" stopColor="#D62E46" />
        </RadialGradient>
        <RadialGradient id={`${id}ok`} cx="35%" cy="30%" r="70%">
          <Stop offset="0" stopColor="#C6F7D2" />
          <Stop offset="0.6" stopColor="#2DBE60" />
          <Stop offset="1" stopColor="#1B8C45" />
        </RadialGradient>
        <RadialGradient id={`${id}off`} cx="35%" cy="30%" r="70%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#DCD6EE" />
          <Stop offset="1" stopColor="#BDB5D6" />
        </RadialGradient>
      </Defs>
      <Rect x="4" y="6" width="104" height="102" rx="30" fill="#F2C994" />
      <Rect x="4" y="2" width="104" height="100" rx="30" fill={`url(#${id}pad)`} />
      {CORNERS.map((c) => {
        const share = has ? pressure[c.key] / total : 0;
        const r = has ? Math.max(8, Math.min(20, share * 60)) : 9;
        const fill = `url(#${id}${!has ? "off" : bad && share > 0.27 ? "hot" : "ok"})`;
        return (
          <G key={c.key}>
            <Circle cx={c.cx} cy={c.cy} r={r} fill={fill} />
            <Ellipse cx={c.cx - r * 0.3} cy={c.cy - r * 0.38} rx={r * 0.3} ry={r * 0.17} fill="#FFFFFF" opacity={0.7} />
          </G>
        );
      })}
      {has && bad && ARROWS[posture] ? (
        <Path d={ARROWS[posture]} fill="none" stroke={colors.ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
    </Svg>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  crown: {
    width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center",
    boxShadow: "inset 0px 3px 0px rgba(255,255,255,0.6), 0px 5px 0px #D49400, 0px 10px 18px rgba(212,148,0,0.35)",
  },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  onlineDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.green, boxShadow: "0px 0px 0px 3px #D5F5E0" },
  statusRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  tag: { alignSelf: "flex-start", paddingVertical: 2, paddingHorizontal: 10, borderRadius: 10, overflow: "hidden" },
  actions: { flexDirection: "row", gap: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tileShadow: { width: "48.5%", flexGrow: 1, borderRadius: 22, boxShadow: shadows.tile },
  tile: { borderRadius: 22, borderWidth: 2, borderColor: "#FFFFFF", paddingVertical: 10, paddingHorizontal: 14, overflow: "hidden", minHeight: 84 },
  tileArt: { position: "absolute", right: -4, top: -4 },
  mission: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 22 },
});
