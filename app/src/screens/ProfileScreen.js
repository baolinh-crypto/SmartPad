import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, text } from "../theme";
import { Screen, BackHeader, PrimaryButton, ProgressBar } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { createChild, updateChild } from "../data/actions";
import { DAY_MS } from "../data/stats";

// Bước 2/4 khi thiết lập: hồ sơ con và nhóm tuổi (design/html/Profile.html).
// route.params.mode = "new" → tạo con mới; còn lại → sửa hồ sơ con đang xem.
const GROUPS = [
  {
    key: "kid",
    title: "5–11 tuổi · Phụ huynh đồng hành",
    desc: "Rung nhẹ kèm đèn dễ hiểu · Báo phụ huynh khi con vẫn ngồi sai sau nhiều lần nhắc · Sao thưởng sau mỗi buổi học",
  },
  {
    key: "teen",
    title: "12–17 tuổi · Tự quản",
    desc: "Con dùng app riêng để tự xem thống kê và hẹn giờ học · Phụ huynh chỉ nhận tóm tắt tuần, trừ khi con bật chia sẻ",
  },
];
const AI_DAYS = 14;

export default function ProfileScreen({ navigation, route }) {
  const { uid, child: activeChild, now } = useFamily();
  const editing = route.params?.mode !== "new" && activeChild;
  const child = editing ? activeChild : null;

  const [name, setName] = useState(child?.name ?? "");
  const [age, setAge] = useState(child?.age ? String(child.age) : "");
  const [group, setGroup] = useState(child?.group ?? "kid");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Số ngày đã dùng (AI cần 14 ngày để học thói quen ngồi của con)
  const created = child?.createdAt?.toMillis?.();
  const aiDay = created ? Math.min(AI_DAYS, Math.floor((now - created) / DAY_MS) + 1) : 0;
  const displayName = name.trim() || "con";

  async function submit() {
    const ageNum = Number(age);
    if (!name.trim()) return setError("Nhập tên của con.");
    if (!Number.isInteger(ageNum) || ageNum < 3 || ageNum > 17) return setError("Tuổi của con từ 3 đến 17.");
    setError("");
    setSaving(true);
    try {
      if (child) {
        await updateChild(uid, child.id, { name: name.trim(), age: ageNum, group });
        // Đã có đệm thì lưu xong là xong; chưa có thì đi tiếp bước ghép đôi
        if (child.padId) navigation.goBack();
        else navigation.navigate("Pair", { childId: child.id });
      } else {
        const id = await createChild(uid, { name: name.trim(), age: ageNum, group });
        navigation.navigate("Pair", { childId: id });
      }
    } catch (e) {
      setError("Không lưu được: " + (e.code || e.message));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen gap={16} style={{ paddingBottom: 28 }}>
        <BackHeader caption="Bước 2 / 4 · Hồ sơ của con" onBack={() => navigation.goBack()} />

        <View style={{ gap: 6 }}>
          <Text style={[text(24, "bold"), { lineHeight: 30 }]}>Con thuộc nhóm tuổi nào?</Text>
          <Text style={[text(14, "regular", colors.body), { lineHeight: 20 }]}>
            SmartPad đổi cách nhắc và cách báo cho phù hợp với từng lứa tuổi.
          </Text>
        </View>

        <View style={styles.inputRow}>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={text(13, "semibold")}>Tên con</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="vd. An" placeholderTextColor={colors.faint} />
          </View>
          <View style={[styles.field, { width: 110 }]}>
            <Text style={text(13, "semibold")}>Tuổi</Text>
            <TextInput style={styles.input} value={age} onChangeText={setAge} keyboardType="number-pad" maxLength={2} placeholder="8" placeholderTextColor={colors.faint} />
          </View>
        </View>

        {/* Hai thẻ chọn nhóm tuổi: thẻ đang chọn có nền tối */}
        {GROUPS.map((g) => {
          const selected = g.key === group;
          return (
            <Pressable
              key={g.key}
              onPress={() => setGroup(g.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.group, selected ? styles.groupOn : styles.groupOff]}
            >
              <View style={styles.groupTitleRow}>
                <Text style={[text(17, "bold", selected ? colors.cream : colors.ink), { flex: 1 }]}>{g.title}</Text>
                {selected && (
                  <View style={styles.groupCheck}>
                    <Text style={text(13, "bold", colors.ink)}>✓</Text>
                  </View>
                )}
              </View>
              <Text style={[text(13, "regular", selected ? colors.inkText : colors.body), { lineHeight: 20 }]}>{g.desc}</Text>
            </Pressable>
          );
        })}

        {/* AI cá nhân hóa */}
        <View style={styles.aiCard}>
          <View style={styles.rowBetween}>
            <Text style={text(14, "semibold")}>AI cá nhân hóa cho {displayName}</Text>
            <Text style={text(12, "regular", colors.muted)}>{child ? `Ngày ${aiDay} / ${AI_DAYS}` : "Bắt đầu sau khi ghép đệm"}</Text>
          </View>
          <ProgressBar percent={(aiDay / AI_DAYS) * 100} />
          <Text style={[text(12, "regular", colors.body), { lineHeight: 17 }]}>
            SmartPad đang học cách {displayName} hay ngồi để chỉnh ngưỡng nhắc cho riêng con. Hoàn thành sau 14 ngày dùng.
          </Text>
        </View>

        <View style={styles.privacy}>
          <Ionicons name="lock-closed-outline" size={16} color={colors.tealDark} />
          <Text style={text(12, "regular", colors.body)}>Không camera, không ghi âm. Chỉ đo lực dưới mặt đệm.</Text>
        </View>

        {error ? <Text style={text(13, "regular", "#B42318")}>{error}</Text> : null}
        <View style={{ flex: 1 }} />
        <PrimaryButton
          title={saving ? "Đang lưu…" : child?.padId ? "Lưu hồ sơ" : "Tiếp tục: kết nối đệm"}
          onPress={saving ? undefined : submit}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  inputRow: { flexDirection: "row", gap: 10 },
  field: { gap: 6 },
  input: {
    ...text(15), padding: 12, borderWidth: 1, borderColor: colors.inputBorder,
    borderRadius: 12, backgroundColor: colors.card,
  },
  group: { borderRadius: 20, borderWidth: 2, padding: 16, gap: 8 },
  groupOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  groupOff: { backgroundColor: colors.card, borderColor: colors.border },
  groupTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  groupCheck: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: colors.rustSoft,
    alignItems: "center", justifyContent: "center",
  },
  aiCard: { backgroundColor: colors.sand, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, gap: 8 },
  privacy: { flexDirection: "row", alignItems: "center", gap: 8 },
});
