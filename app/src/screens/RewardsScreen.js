import { useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, text } from "../theme";
import { Screen, Card, ProgressBar, CheckDot, EditModal, EmptyState } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { updateChild } from "../data/actions";
import { rewardStats } from "../data/stats";

const WEEK_GOAL = 5; // mục tiêu: 5 ngày ngồi đúng ≥ 80% mỗi tuần

export default function RewardsScreen({ navigation }) {
  const { uid, child, pad, events, now, online } = useFamily();
  const [editing, setEditing] = useState(false);

  const r = useMemo(
    () => rewardStats(events, pad, online, childSettings(child), now),
    [events, pad, online, child, now]
  );

  if (!child) {
    return (
      <Screen>
        <Text style={text(22, "bold")}>Sao thưởng</Text>
        <EmptyState icon="star-outline" title="Chưa có sao thưởng" message="Tạo hồ sơ con để bắt đầu tích sao." actionLabel="Bắt đầu thiết lập" onAction={() => navigation.navigate("Profile", { mode: "new" })} />
      </Screen>
    );
  }

  const reward = child.reward;
  const rewardPercent = reward?.cost ? Math.min(100, Math.round((r.total / reward.cost) * 100)) : 0;
  const rows = [r.badges.slice(0, 3), r.badges.slice(3)];

  // Lưu phần thưởng: kiểm tra số sao hợp lệ, trả về câu lỗi nếu sai
  async function saveReward(v) {
    const cost = Number(v.cost);
    if (!v.title.trim()) return "Nhập tên phần thưởng.";
    if (!Number.isInteger(cost) || cost <= 0) return "Số sao phải là số nguyên dương.";
    await updateChild(uid, child.id, { reward: { title: v.title.trim(), cost } });
    return null;
  }

  return (
    <Screen>
      <Text style={text(22, "bold")}>Sao thưởng của {child.name}</Text>

      {/* Tổng sao */}
      <View style={styles.hero}>
        <Ionicons name="star" size={64} color={colors.rustSoft} />
        <View style={{ gap: 2, flex: 1 }}>
          <Text style={text(34, "bold", colors.cream)}>{r.total} sao</Text>
          <Text style={text(13, "regular", colors.inkText)}>
            +{r.today} sao hôm nay{r.streak > 0 ? ` · chuỗi ${r.streak} ngày liên tiếp` : ""}
          </Text>
        </View>
      </View>

      {/* Mục tiêu tuần */}
      <Card style={styles.goalCard}>
        <View style={styles.rowBetween}>
          <Text style={text(14, "semibold")}>Mục tiêu tuần</Text>
          <Text style={text(13, "regular", colors.muted)}>{r.goodDaysThisWeek} / {WEEK_GOAL} ngày ngồi đúng ≥ 80%</Text>
        </View>
        <View style={styles.weekRow}>
          {r.weekDays.map((d) => (
            <View key={d.label} style={styles.dayCol}>
              {d.status === "done" && <CheckDot size={32} fontSize={13} />}
              {d.status === "today" && <View style={[styles.dayCircle, styles.dayToday]} />}
              {(d.status === "todo" || d.status === "missed") && <View style={[styles.dayCircle, { backgroundColor: colors.line }]} />}
              <Text style={text(11, "regular", colors.muted)}>{d.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Huy hiệu: lưới 3 cột, huy hiệu chưa đạt hiện ổ khóa */}
      <Text style={text(14, "semibold")}>Huy hiệu</Text>
      <View style={styles.badgeGrid}>
        {rows.map((row, i) => (
          <View key={i} style={styles.badgeRow}>
            {row.map((b) => (
              <View key={b.key} style={[styles.badge, !b.earned && styles.badgeLocked]}>
                <View style={[styles.badgeIcon, { backgroundColor: b.earned ? colors[b.bg] : colors.locked }]}>
                  <Ionicons name={b.earned ? b.icon : "lock-closed-outline"} size={b.earned ? 22 : 20} color={b.earned ? colors[b.color] : colors.faint} />
                </View>
                <Text style={[text(12, b.earned ? "semibold" : "regular", b.earned ? colors.ink : colors.muted), { textAlign: "center" }]}>
                  {b.label}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>

      {/* Phần thưởng bố mẹ đặt */}
      <View style={styles.parentCard}>
        <View style={styles.rowBetween}>
          <Text style={text(14, "semibold")}>Phần thưởng bố mẹ đặt</Text>
          <Pressable onPress={() => setEditing(true)}>
            <Text style={text(13, "semibold", colors.rust)}>{reward ? "Sửa" : "+ Thêm"}</Text>
          </Pressable>
        </View>
        {reward ? (
          <>
            <View style={styles.rowBetween}>
              <Text style={text(13)}>{reward.title}</Text>
              <Text style={text(13, "bold", colors.rust)}>{reward.cost} sao</Text>
            </View>
            <ProgressBar percent={rewardPercent} height={6} fill={colors.rust} />
          </>
        ) : (
          <Text style={text(13, "regular", colors.muted)}>Đặt một phần thưởng để con có mục tiêu tích sao.</Text>
        )}
      </View>
      <Text style={text(11, "regular", colors.faint)}>Tính sao: +1 mỗi lần con tự chỉnh sau rung nhắc, +1 mỗi 30 phút học (30 ngày gần nhất).</Text>

      <EditModal
        visible={editing}
        title="Phần thưởng bố mẹ đặt"
        fields={[
          { key: "title", label: "Phần thưởng", value: reward?.title ?? "", placeholder: "vd. Cuối tuần đi công viên" },
          { key: "cost", label: "Cần bao nhiêu sao", value: reward?.cost ?? 150, keyboardType: "number-pad" },
        ]}
        onSave={saveReward}
        onClose={() => setEditing(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  hero: {
    backgroundColor: colors.ink, borderRadius: 24, paddingVertical: 18, paddingHorizontal: 20,
    flexDirection: "row", alignItems: "center", gap: 16,
  },
  goalCard: { paddingHorizontal: 16, gap: 10 },
  weekRow: { flexDirection: "row", gap: 6 },
  dayCol: { flex: 1, alignItems: "center", gap: 4 },
  dayCircle: { width: 32, height: 32, borderRadius: 16 },
  dayToday: { borderWidth: 2, borderStyle: "dashed", borderColor: colors.rust },
  badgeGrid: { gap: 10 },
  badgeRow: { flexDirection: "row", gap: 10 },
  badge: {
    flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16,
    paddingVertical: 12, paddingHorizontal: 8, alignItems: "center", gap: 6,
  },
  badgeLocked: { backgroundColor: colors.paper, borderColor: colors.inputBorder, borderStyle: "dashed" },
  badgeIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  parentCard: { backgroundColor: colors.sand, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, gap: 8 },
});
