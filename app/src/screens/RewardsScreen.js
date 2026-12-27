// Huy hiệu — design/v2/html/V2Rewards.html (tab thứ 3)
import { useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, text, display, shadows } from "../theme";
import { Screen, Card, PurpleCard, GradientTitle, CandyButton, Art, Sphere, StatChip, ProgressBar, EditModal, EmptyState } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { updateChild, redeemReward } from "../data/actions";
import { rewardStats } from "../data/stats";
import { starBalance, nextSkinGoal } from "../data/skins";

// Màu ô huy hiệu theo thiết kế: nền chuyển màu + cạnh dưới đậm
const BADGE_TONES = {
  yellow: { colors: ["#FFF6C4", "#FFD34D"], edge: "#E0A800" },
  green: { colors: ["#E1FBE9", "#9EE8B4"], edge: "#3DBA69" },
  pink: { colors: ["#FFE6EE", "#FFADC6"], edge: "#E86A92" },
  cyan: { colors: ["#E3F8FF", "#A9E4FF"], edge: "#3FB2E0" },
  orange: { colors: ["#FFF0E2", "#FFC596"], edge: "#F08A3C" },
  purple: { colors: ["#F1ECFF", "#C9B8FF"], edge: "#8E6BFF" },
  locked: { colors: ["#F1EEF8", "#D9D5E8"], edge: "#C4BFD8" },
};
const DECOS = [
  ["deco-cloud", 270, -6, 110],
  ["deco-flower", -12, 690, 44, -10],
  ["deco-sparkle", 352, 676, 22],
  ["deco-bubble", 330, 720, 26],
];

export default function RewardsScreen({ navigation }) {
  const { uid, child, pad, events, now, online } = useFamily();
  const [editing, setEditing] = useState(false);
  const settings = useMemo(() => childSettings(child), [child]);
  const r = useMemo(() => rewardStats(events, pad, online, settings, now), [events, pad, online, settings, now]);

  if (!child) {
    return (
      <Screen decos={DECOS}>
        <GradientTitle>Huy hiệu</GradientTitle>
        <EmptyState title="Chưa có sao thưởng" message="Tạo hồ sơ con để bắt đầu tích sao." actionLabel="Bắt đầu thiết lập" onAction={() => navigation.navigate("Profile", { mode: "new" })} />
      </Screen>
    );
  }

  const stars = starBalance(r.total, child);
  const goal = nextSkinGoal(child);
  const reward = child.reward;

  async function saveReward(v) {
    const cost = Number(v.cost);
    if (!v.title.trim()) return "Nhập tên phần thưởng.";
    if (!Number.isInteger(cost) || cost <= 0) return "Số sao phải là số nguyên dương.";
    await updateChild(uid, child.id, { reward: { title: v.title.trim(), cost } });
    return null;
  }

  function redeem() {
    if (stars < reward.cost) {
      Alert.alert("Chưa đủ sao", `${child.name} cần thêm ${reward.cost - stars} sao nữa để đổi "${reward.title}".`);
      return;
    }
    Alert.alert("Đổi phần thưởng?", `Dùng ${reward.cost} sao để đổi "${reward.title}".`, [
      { text: "Để sau", style: "cancel" },
      {
        text: "Đổi luôn",
        onPress: () =>
          redeemReward(uid, child.id, reward)
            .then(() => Alert.alert("Đổi thành công!", "Bố mẹ nhớ giữ lời hứa nhé."))
            .catch((e) => Alert.alert("Không đổi được", e.code)),
      },
    ]);
  }

  return (
    <Screen decos={DECOS}>
      <GradientTitle>Huy hiệu</GradientTitle>

      {/* Kho sao → bấm để mở Bộ sưu tập vỏ đệm */}
      <Pressable onPress={() => navigation.navigate("Skins")} accessibilityRole="button" accessibilityLabel="Mở bộ sưu tập vỏ đệm">
        <PurpleCard style={styles.bank}>
          <Art name="deco-sparkle" size={26} style={{ position: "absolute", right: 120, top: 12 }} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={text(13, "bold", "#FFFFFF")}>KHO SAO CỦA {child.name.toUpperCase()}</Text>
            <View style={styles.bankRow}>
              <Art name="deco-star" size={40} />
              <Text style={[display(42, "#FFFFFF"), { lineHeight: 46 }]}>{stars}</Text>
            </View>
            <Text style={text(13, "semibold", "#FFFFFF")}>
              {goal
                ? stars >= goal.price
                  ? `Đủ sao mở skin ${goal.name} rồi! ›`
                  : `Còn ${goal.price - stars} sao để mở skin ${goal.name} ›`
                : "Đã mở hết vỏ đệm! Xem bộ sưu tập ›"}
            </Text>
            <ProgressBar percent={goal ? (stars / goal.price) * 100 : 100} height={14} tone="yellow" track="rgba(255,255,255,0.35)" />
          </View>
          <Art name="mascot-meo-sao-bang" size={100} />
        </PurpleCard>
      </Pressable>

      {/* Chuỗi tuần này */}
      <Card style={{ padding: 14, gap: 10 }}>
        <View style={styles.rowBetween}>
          <Text style={display(19)}>Chuỗi tuần này</Text>
          <StatChip icon={<Art name="deco-flame" size={24} />} label={`${r.streak} ngày`} tint="#FFE9DA" />
        </View>
        <View style={styles.rowBetween}>
          {r.weekDays.map((d) => (
            <View key={d.label} style={styles.dayCol}>
              {d.status === "done" ? (
                <Sphere size={36} tone="green">
                  <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                </Sphere>
              ) : (
                <View style={[styles.dayEmpty, d.status === "today" && styles.dayToday]} />
              )}
              <Text style={text(12, "bold")}>{d.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Bộ sưu tập huy hiệu: 4 cột */}
      <View style={styles.rowBetween}>
        <Text style={display(19)}>Bộ sưu tập huy hiệu</Text>
        <Text style={text(14, "bold", colors.purpleDark)}>{r.badges.filter((b) => b.earned).length} / {r.badges.length}</Text>
      </View>
      <View style={styles.badgeGrid}>
        {r.badges.map((b) => {
          const tone = BADGE_TONES[b.earned ? b.tone : "locked"];
          return (
            <View key={b.key} style={styles.badge}>
              <LinearGradient
                colors={tone.colors}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={[styles.badgeIcon, { boxShadow: `inset 0px 3px 0px rgba(255,255,255,0.6), 0px 5px 0px ${tone.edge}, 0px 10px 16px rgba(84,52,170,0.18)` }]}
              >
                {b.earned ? <Art name={b.art} size={40} /> : <Ionicons name="lock-closed-outline" size={24} color={colors.muted} />}
              </LinearGradient>
              <Text style={[text(12, "bold", b.earned ? colors.ink : colors.muted), { textAlign: "center", lineHeight: 15 }]}>{b.label}</Text>
            </View>
          );
        })}
      </View>

      {/* Phần thưởng bố mẹ hứa */}
      {reward ? (
        <Card colors={["#FFFFFF", "#FFF6DC"]} style={styles.parent}>
          <Art name="deco-gift" size={48} />
          <Pressable style={{ flex: 1 }} onPress={() => setEditing(true)}>
            <Text style={text(15, "bold")}>Bố mẹ hứa: {reward.title}</Text>
            <Text style={text(13, "medium", colors.muted)}>Đổi bằng {reward.cost} sao · bấm để sửa</Text>
          </Pressable>
          <CandyButton title="Đổi" variant="pink" height={42} fontSize={16} edge={5} onPress={redeem} style={{ minWidth: 76 }} />
        </Card>
      ) : (
        <Card colors={["#FFFFFF", "#FFF6DC"]} style={styles.parent}>
          <Art name="deco-gift" size={48} />
          <Text style={[text(14, "medium", colors.muted), { flex: 1 }]}>Đặt một phần thưởng để con có mục tiêu tích sao.</Text>
          <CandyButton title="Thêm" variant="pink" height={42} fontSize={16} edge={5} onPress={() => setEditing(true)} />
        </Card>
      )}
      <Text style={[text(12, "medium", colors.muted), { textAlign: "center" }]}>
        +1 sao mỗi lần con tự chỉnh sau rung nhắc, +1 sao mỗi 30 phút học.
      </Text>

      <EditModal
        visible={editing}
        title="Phần thưởng bố mẹ hứa"
        fields={[
          { key: "title", label: "Phần thưởng", value: reward?.title ?? "", placeholder: "vd. Cuối tuần đi công viên" },
          { key: "cost", label: "Cần bao nhiêu sao", value: reward?.cost ?? 100, keyboardType: "number-pad" },
        ]}
        onSave={saveReward}
        onClose={() => setEditing(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bank: { flexDirection: "row", alignItems: "center", gap: 10, overflow: "visible" },
  bankRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dayCol: { alignItems: "center", gap: 4 },
  dayEmpty: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.pill, boxShadow: "inset 0px 2px 4px rgba(42,35,80,0.12)" },
  dayToday: { borderWidth: 2, borderColor: "#B9A8F5", borderStyle: "dashed" },
  badgeGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: 14 },
  badge: { width: "25%", alignItems: "center", gap: 6, paddingHorizontal: 2 },
  badgeIcon: { width: 68, height: 68, borderRadius: 24, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-4deg" }] },
  parent: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, boxShadow: shadows.card },
});
