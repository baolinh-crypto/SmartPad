// Thống kê — design/v2/html/V2Stats.html
import { useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, LinearGradient as SvgGradient, Stop, Circle } from "react-native-svg";
import { colors, text, display } from "../theme";
import { Screen, Card, GradientTitle, Segmented, ProgressBar, Art, EmptyState, PremiumPromo, useSvgId } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { periodStats, rewardStats, formatStudy } from "../data/stats";
import { postureInfo } from "../posture";

const BAR_MAX = 86; // chiều cao cột cao nhất (px)
const DIRECTIONS = [
  { code: "lean_left", tone: "red" },
  { code: "lean_forward", tone: "orange" },
  { code: "lean_right", tone: "cyan" },
  { code: "lean_back", tone: "lilac" },
];
const PREV_LABEL = { "Tuần": "tuần trước", "Tháng": "tháng trước" };
const DECOS = [
  ["deco-cloud", 290, -20, 90],
  ["deco-sparkle", 200, 24, 20],
  ["deco-flower", -14, 520, 40, -10],
];

const pct = (x) => (x == null ? "—" : `${Math.round(x * 100)}%`);

export default function StatsScreen({ navigation }) {
  const { child, pad, events, now, online } = useFamily();
  const [period, setPeriod] = useState("Tuần");
  const settings = useMemo(() => childSettings(child), [child]);
  const s = useMemo(() => periodStats(events, pad, online, period, now), [events, pad, online, period, now]);
  const r = useMemo(() => rewardStats(events, pad, online, settings, now), [events, pad, online, settings, now]);

  if (!child) {
    return (
      <Screen decos={DECOS}>
        <GradientTitle>Thống kê</GradientTitle>
        <EmptyState title="Chưa có số liệu" message="Tạo hồ sơ con và ghép đôi đệm để xem thống kê." actionLabel="Bắt đầu thiết lập" onAction={() => navigation.navigate("Profile", { mode: "new" })} />
      </Screen>
    );
  }

  const { total, prev } = s;
  const maxBar = Math.max(...s.bins.map((b) => b.value), 1);

  // So với kỳ trước
  let change = null;
  if (prev && prev.studySec > 0) {
    const diff = Math.round(((total.studySec - prev.studySec) / prev.studySec) * 100);
    change = { label: `${diff >= 0 ? "+" : ""}${diff}% so với ${PREV_LABEL[period]}`, up: diff >= 0 };
  }
  const selfRate = total.buzzed ? total.selfCorrected / total.buzzed : null;
  const prevSelf = prev?.buzzed ? prev.selfCorrected / prev.buzzed : null;
  const delta = (cur, old) => (cur == null || old == null ? null : Math.round((cur - old) * 100));
  const goodDelta = delta(total.goodRatio, prev?.goodRatio);
  const selfDelta = delta(selfRate, prevSelf);

  // Hướng lệch: % trong các lần đệm phải rung nhắc
  const dirTotal = Object.values(total.directions).reduce((a, b) => a + b, 0);
  const directions = DIRECTIONS
    .map((d) => ({ ...d, label: postureInfo(d.code).label, percent: dirTotal ? Math.round(((total.directions[d.code] ?? 0) / dirTotal) * 100) : 0 }))
    .sort((a, b) => b.percent - a.percent);

  return (
    <Screen decos={DECOS}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}><GradientTitle>Thống kê</GradientTitle></View>
        <Segmented options={["Tuần", "Tháng"]} value={period} onChange={setPeriod} />
      </View>

      {/* Thời gian ngồi học + cột */}
      <Card style={{ paddingVertical: 14, gap: 10 }}>
        <View style={[styles.rowBetween, { alignItems: "flex-end", gap: 8 }]}>
          <View>
            <Text style={text(13, "bold", colors.muted)}>THỜI GIAN NGỒI HỌC</Text>
            <Text style={display(28)}>{formatStudy(total.studySec)}</Text>
          </View>
          {change && (
            <Text style={[styles.change, text(13, "bold", change.up ? colors.greenText : colors.coral), { backgroundColor: change.up ? colors.greenSoft : colors.coralSoft }]}>
              {change.label}
            </Text>
          )}
        </View>
        <View style={styles.chart}>
          {s.bins.map((b, i) => {
            const current = i === s.current;
            return (
              <View key={b.label} style={styles.barCol}>
                {b.value > 0 && (
                  <LinearGradient
                    colors={current ? ["#FFE68A", "#FFC72C", "#F5A800"] : ["#C9B8FF", "#8E6BFF", "#6C4DFF"]}
                    locations={[0, 0.55, 1]}
                    style={[styles.bar, { height: Math.max(14, (b.value / maxBar) * BAR_MAX) }]}
                  />
                )}
                <Text style={text(period === "Tháng" ? 10 : 12, "bold", current ? colors.ink : colors.muted)} numberOfLines={1}>{b.label}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      {/* 3 ô: ngồi đúng, tự chỉnh, chuỗi dài nhất */}
      <View style={styles.tiles}>
        <Card style={styles.tile}>
          <Ring value={total.goodRatio} colors={["#5DD88A", "#1E9A4C"]} />
          <Text style={styles.tileLabel}>Ngồi đúng</Text>
          {goodDelta != null && <Delta value={goodDelta} period={period} />}
        </Card>
        <Card style={styles.tile}>
          <Ring value={selfRate} colors={["#FFE68A", "#F5A800"]} />
          <Text style={styles.tileLabel}>Con tự chỉnh</Text>
          {selfDelta != null && <Delta value={selfDelta} period={period} />}
        </Card>
        <Card style={styles.tile}>
          <Art name="mascot-gau-mat" size={56} />
          <Text style={styles.tileLabel}>Chuỗi dài nhất</Text>
          <Text style={display(18, colors.purpleDark)}>{r.longest} ngày</Text>
        </Card>
      </View>

      {/* Hay lệch về đâu? */}
      <Card style={{ paddingVertical: 12, gap: 7 }}>
        <Text style={display(18)}>Hay lệch về đâu?</Text>
        {dirTotal === 0 ? (
          <Text style={text(13, "medium", colors.muted)}>Chưa có lần rung nhắc nào trong kỳ này.</Text>
        ) : (
          directions.map((d) => (
            <View key={d.code} style={styles.dirRow}>
              <Text style={[text(13, "bold"), { width: 86 }]}>{d.label}</Text>
              <View style={{ flex: 1 }}><ProgressBar percent={d.percent} tone={d.tone} /></View>
              <Text style={[text(13, "bold"), { width: 36, textAlign: "right" }]}>{d.percent}%</Text>
            </View>
          ))
        )}
      </Card>

      {/* Mở khóa Premium: phân tích sức khỏe tư thế */}
      <PremiumPromo
        kicker="MỞ KHÓA VỚI PREMIUM"
        title="Phân tích sức khỏe tư thế bằng AI"
        sub="AI đọc thói quen ngồi của bé và gợi ý cách ngồi tốt hơn."
        onPress={() => navigation.navigate("PremiumIntro")}
      />
    </Screen>
  );
}

// Vòng tròn phần trăm 64×64, nét chuyển màu
function Ring({ value, colors: [c1, c2] }) {
  const size = 64;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const p = value == null ? 0 : Math.max(0, Math.min(1, value));
  const id = useSvgId("ring");
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c1} />
            <Stop offset="1" stopColor={c2} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="#EEE8FF" strokeWidth={stroke} fill="#FFFFFF" />
        {p > 0 && (
          <Circle
            cx={size / 2} cy={size / 2} r={radius} stroke={`url(#${id})`} strokeWidth={stroke} fill="none"
            strokeDasharray={`${length * p} ${length}`} strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <Text style={display(17)}>{pct(value)}</Text>
    </View>
  );
}

function Delta({ value, period }) {
  return (
    <Text style={text(12, "semibold", value >= 0 ? colors.greenText : colors.coral)}>
      {value >= 0 ? "+" : ""}{value}% {period === "Tuần" ? "tuần này" : "tháng này"}
    </Text>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  change: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, overflow: "hidden", flexShrink: 1, textAlign: "center" },
  chart: { height: 108, flexDirection: "row", alignItems: "flex-end", gap: 4 },
  barCol: { flex: 1, alignItems: "center", gap: 6 },
  bar: { width: 26, borderRadius: 13, boxShadow: "0px 4px 8px rgba(84,52,170,0.2)" },
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, alignItems: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 6 },
  tileLabel: { ...text(13, "bold"), textAlign: "center" },
  dirRow: { flexDirection: "row", alignItems: "center", gap: 10 },
});
