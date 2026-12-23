import { useMemo, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, text } from "../theme";
import { Screen, Card, Segmented, EmptyState } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { periodStats, formatStudy } from "../data/stats";
import { postureInfo } from "../posture";

const BAR_MAX = 100; // chiều cao cột cao nhất (px), khung biểu đồ cao 120
const DIRECTION_COLORS = [colors.rust, colors.rustSoft, colors.sage, colors.inputBorder];
const TIPS = {
  lean_left: "con hay lệch trái, thử kê điện thoại thẳng trước mặt.",
  lean_right: "con hay lệch phải, kiểm tra đèn bàn và vở có đặt lệch sang phải không.",
  lean_forward: "con hay chồm về trước, thử nâng sách lên hoặc kéo ghế sát bàn hơn.",
  lean_back: "con hay ngả ra sau, có thể ghế quá sâu, thử kê thêm gối tựa lưng.",
};
const PREV_LABEL = { "Ngày": "hôm qua", "Tuần": "tuần trước" };

const pct = (x) => (x == null ? "—" : `${Math.round(x * 100)}%`);

export default function StatsScreen({ navigation }) {
  const { profile, child, pad, events, now, online } = useFamily();
  const [period, setPeriod] = useState("Tuần");
  const premium = profile?.plan === "premium_trial" || profile?.plan === "premium";

  const s = useMemo(() => periodStats(events, pad, online, period, now), [events, pad, online, period, now]);

  if (!child) {
    return (
      <Screen>
        <Text style={text(22, "bold")}>Thống kê</Text>
        <EmptyState icon="bar-chart-outline" title="Chưa có số liệu" message="Tạo hồ sơ con và ghép đôi đệm để xem thống kê." actionLabel="Bắt đầu thiết lập" onAction={() => navigation.navigate("Profile", { mode: "new" })} />
      </Screen>
    );
  }

  const { total, prev } = s;
  const maxBar = Math.max(...s.bins.map((b) => b.value), 1);

  // So với kỳ trước: "+12% so với tuần trước"
  let change = "";
  if (prev && prev.studySec > 0) {
    const diff = Math.round(((total.studySec - prev.studySec) / prev.studySec) * 100);
    change = `${diff >= 0 ? "+" : ""}${diff}% so với ${PREV_LABEL[period]}`;
  }

  // Hướng lệch: tỉ lệ % trong các lần đệm phải rung nhắc
  const dirTotal = Object.values(total.directions).reduce((a, b) => a + b, 0);
  const directions = Object.entries(total.directions)
    .sort((a, b) => b[1] - a[1])
    .map(([code, count], i) => ({
      code, label: postureInfo(code).label, percent: Math.round((count / dirTotal) * 100), color: DIRECTION_COLORS[i] ?? colors.inputBorder,
    }));
  const selfRate = total.buzzed ? total.selfCorrected / total.buzzed : null;

  return (
    <Screen>
      <View style={styles.rowBetween}>
        <Text style={text(22, "bold")}>Thống kê</Text>
        <Text style={styles.premium}>{premium ? "PREMIUM" : "BASIC"}</Text>
      </View>

      <Segmented options={["Ngày", "Tuần", "Tháng"]} value={period} onChange={setPeriod} />

      {/* Thời gian ngồi học + biểu đồ cột */}
      <Card style={styles.bigCard}>
        <View style={[styles.rowBetween, { alignItems: "flex-end" }]}>
          <View style={{ gap: 2 }}>
            <Text style={text(12, "regular", colors.muted)}>Thời gian ngồi học {s.label}</Text>
            <Text style={text(26, "bold")}>{formatStudy(total.studySec)}</Text>
          </View>
          {change ? <Text style={text(12, "semibold", change.startsWith("+") ? colors.tealDark : colors.rust)}>{change}</Text> : null}
        </View>

        <View style={styles.chart}>
          {s.bins.map((b, i) => (
            <View key={b.label} style={styles.barCol}>
              <View
                style={[
                  styles.bar,
                  { height: b.value > 0 ? Math.max(4, (b.value / maxBar) * BAR_MAX) : 0, backgroundColor: i === s.current ? colors.ink : colors.sage },
                ]}
              />
            </View>
          ))}
        </View>
        <View style={styles.dayRow}>
          {s.bins.map((b, i) => (
            <Text key={b.label} style={[text(11, i === s.current ? "bold" : "regular", i === s.current ? colors.ink : colors.muted), styles.dayLabel]}>
              {b.label}
            </Text>
          ))}
        </View>
      </Card>

      {/* Hai ô tỉ lệ */}
      <View style={styles.gridRow}>
        <View style={[styles.tile, { backgroundColor: colors.ink }]}>
          <Text style={text(12, "regular", colors.inkText)}>Tỉ lệ ngồi đúng tư thế</Text>
          <Text style={text(26, "bold", colors.cream)}>{pct(total.goodRatio)}</Text>
          <Text style={text(11, "regular", colors.sage)}>
            {prev ? `${PREV_LABEL[period]} ${pct(prev.goodRatio)} · ` : ""}tự chỉnh {pct(selfRate)}
          </Text>
        </View>
        <View style={[styles.tile, styles.tileLight]}>
          <Text style={text(12, "regular", colors.muted)}>Phụ huynh phải can thiệp</Text>
          <Text style={text(26, "bold")}>{total.parentNotified} lần</Text>
          <Text style={text(11, "regular", colors.faint)}>
            {prev ? `${PREV_LABEL[period]} ${prev.parentNotified} lần` : `${total.buzzes} lần rung nhắc`}
          </Text>
        </View>
      </View>

      {/* Hướng lệch hay gặp */}
      <Card style={styles.bigCard}>
        <Text style={text(14, "semibold")}>Hướng lệch hay gặp</Text>
        {directions.length === 0 ? (
          <Text style={text(13, "regular", colors.muted)}>Chưa có lần rung nhắc nào trong kỳ này.</Text>
        ) : (
          <View style={{ gap: 8 }}>
            {directions.map((d) => (
              <View key={d.code} style={styles.dirRow}>
                <Text style={[text(13), { width: 84 }]}>{d.label}</Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${d.percent}%`, backgroundColor: d.color }]} />
                </View>
                <Text style={[text(13), { width: 36, textAlign: "right" }]}>{d.percent}%</Text>
              </View>
            ))}
          </View>
        )}
        {directions[0] && TIPS[directions[0].code] ? (
          <Text style={text(12, "regular", colors.body)}>Gợi ý: {TIPS[directions[0].code]}</Text>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  premium: {
    ...text(12, "bold", colors.rustDark), backgroundColor: colors.blush,
    paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, overflow: "hidden",
  },
  bigCard: { borderRadius: 20, padding: 16, gap: 10 },
  chart: { height: 120, flexDirection: "row", alignItems: "flex-end", borderBottomWidth: 1, borderBottomColor: colors.border },
  barCol: { flex: 1, alignItems: "center" },
  bar: { width: 32, borderRadius: 6 },
  dayRow: { flexDirection: "row" },
  dayLabel: { flex: 1, textAlign: "center" },
  gridRow: { flexDirection: "row", gap: 12 },
  tile: { flex: 1, borderRadius: 18, padding: 14, gap: 4 },
  tileLight: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  dirRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  track: { flex: 1, height: 10, backgroundColor: colors.line, borderRadius: 5 },
  fill: { height: 10, borderRadius: 5 },
});
