// Cài đặt — design/v2/html/V2Settings.html
// Gói Basic: nhắc nhở cố định (báo bố mẹ sau 3 lần nhắc, nhắc nghỉ sau 45 phút).
// Thời khóa biểu và quản lý nhiều bé nằm trong giao diện Premium.
// Mọi thay đổi lưu ngay vào users/{uid}/children/{childId}.settings; đệm đọc cài đặt này.
import { Fragment, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { signOut } from "firebase/auth";
import { LinearGradient } from "expo-linear-gradient";
import { auth } from "../../firebase";
import { colors, text, display } from "../theme";
import { Screen, Card, GradientTitle, Toggle, ValuePill, Avatar, Art, DottedLine, EditModal, PremiumTag } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { childSettings, ALERT_AFTER_BUZZES } from "../data/defaults";
import { updateChild, updateProfile } from "../data/actions";

const SENSITIVITY = [
  { label: "Nhẹ nhàng", percent: 12 },
  { label: "Vừa", percent: 55 },
  { label: "Rất nhạy", percent: 92 },
];
const DECOS = [
  ["deco-cloud", 288, -30, 96],
  ["deco-sparkle", 160, 26, 22],
  ["deco-bubble", 362, 120, 20],
];

export default function SettingsScreen({ navigation }) {
  const { uid, profile, kids, child, pad, online } = useFamily();
  const [editingName, setEditingName] = useState(false);
  const [showNotify, setShowNotify] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [trackWidth, setTrackWidth] = useState(1);
  const s = childSettings(child);

  // Lưu 1 trường cài đặt của con, báo lỗi nếu không lưu được
  function save(path, value) {
    if (!child) return Alert.alert("Chưa có hồ sơ bé", "Tạo hồ sơ bé trước khi cài đặt.");
    updateChild(uid, child.id, { [`settings.${path}`]: value }).catch((e) => Alert.alert("Không lưu được", e.code));
  }

  const sens = SENSITIVITY[s.reminder.sensitivity] ?? SENSITIVITY[1];

  // Bấm vào thanh độ nhạy: chọn mức gần chỗ bấm nhất
  function pickSensitivity(x) {
    const percent = (x / trackWidth) * 100;
    let best = 0;
    SENSITIVITY.forEach((o, i) => { if (Math.abs(o.percent - percent) < Math.abs(SENSITIVITY[best].percent - percent)) best = i; });
    save("reminder.sensitivity", best);
  }

  // Chạm vào thẻ hồ sơ: nhiều bé thì chuyển sang bé tiếp theo, một bé thì mở hồ sơ để sửa
  function onProfilePress() {
    if (!child) return navigation.navigate("Profile", { mode: "new" });
    if (kids.length > 1) {
      const i = kids.findIndex((k) => k.id === child.id);
      return updateProfile(uid, { activeChildId: kids[(i + 1) % kids.length].id });
    }
    navigation.navigate("Profile", { mode: "edit" });
  }

  const moreRows = [
    child && { label: `Sửa hồ sơ của ${child.name}`, onPress: () => navigation.navigate("Profile", { mode: "edit" }) },
    child && !child.padId && { label: `Ghép đôi đệm cho ${child.name}`, onPress: () => navigation.navigate("Pair", { childId: child.id }) },
    { label: "Tên hiển thị của bố mẹ", sub: profile?.parentName || "Chưa đặt", onPress: () => setEditingName(true) },
    { label: "Xem thử chế độ tự quản", sub: "Giao diện cho bé 12–17 tuổi", onPress: () => navigation.navigate("Teen") },
  ].filter(Boolean);

  return (
    <Screen decos={DECOS}>
      <GradientTitle>Cài đặt</GradientTitle>

      {/* Hồ sơ bé + nút Thêm bé (Premium) */}
      <Pressable onPress={onProfilePress} accessibilityRole="button" accessibilityLabel="Hồ sơ bé">
        <Card style={styles.profile}>
          <Avatar size={54} />
          <View style={{ flex: 1 }}>
            <Text style={display(20)} numberOfLines={1}>
              {child ? (child.age ? `Bé ${child.name} · ${child.age} tuổi` : `Bé ${child.name}`) : "Tạo hồ sơ bé"}
            </Text>
            <Text style={text(13, "bold", colors.greenText)}>
              {kids.length > 1 ? "Chạm để đổi hồ sơ bé" : "Chạm để sửa hồ sơ bé"}
            </Text>
          </View>
          <Pressable onPress={() => navigation.navigate("PremiumIntro")} style={styles.addKid} accessibilityRole="button" accessibilityLabel="Thêm bé (Premium)">
            <Text style={[styles.addKidPill, text(13, "bold", "#5937EC")]}>+ Thêm bé</Text>
            <View style={styles.inline}>
              <Art name="deco-crown" size={16} />
              <Text style={text(11, "bold", "#8A5A00")}>Premium</Text>
            </View>
          </Pressable>
        </Card>
      </Pressable>

      {/* Thời khóa biểu: thuộc Premium */}
      <Pressable onPress={() => navigation.navigate("PremiumIntro")} accessibilityRole="button" accessibilityLabel="Thời khóa biểu, tính năng Premium">
        <Card colors={["#FFFFFF", "#FFF2C6"]} style={styles.timetable}>
          <Art name="deco-crown" size={44} />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.inline}>
              <Text style={display(18)}>Thời khóa biểu</Text>
              <PremiumTag />
            </View>
            <Text style={text(13, "medium", colors.muted)}>Lịch học, giờ nghỉ, báo khi con chưa vào chỗ</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Card>
      </Pressable>

      {/* Nhắc nhở (gói Basic) */}
      <Card style={{ paddingVertical: 12, gap: 4 }}>
        <Text style={display(18)}>Nhắc nhở</Text>
        <View style={{ gap: 4, paddingTop: 2, paddingBottom: 8 }}>
          <View style={styles.rowBetween}>
            <Text style={text(15, "bold")}>Độ nhạy khi ngồi lệch</Text>
            <ValuePill>{sens.label}</ValuePill>
          </View>
          <Pressable
            style={styles.slider}
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            onPress={(e) => pickSensitivity(e.nativeEvent.locationX)}
            accessibilityRole="adjustable"
            accessibilityLabel={`Độ nhạy ${sens.label}`}
          >
            <View style={styles.sliderTrack}>
              <LinearGradient colors={["#C9B8FF", "#6C4DFF"]} style={{ width: `${sens.percent}%`, height: 12, borderRadius: 6 }} />
            </View>
            <View style={[styles.thumb, { left: `${sens.percent}%` }]} />
          </Pressable>
          <View style={styles.rowBetween}>
            <Text style={text(12, "semibold", colors.muted)}>Nhẹ nhàng</Text>
            <Text style={text(12, "semibold", colors.muted)}>Rất nhạy</Text>
          </View>
        </View>
        <DottedLine />
        <Row label="Báo bố mẹ sau" sub="Nếu con chưa tự chỉnh" right={<ValuePill>{ALERT_AFTER_BUZZES} lần nhắc</ValuePill>} />
        <DottedLine />
        <Row label="Nhắc nghỉ khi học liên tục" right={<ValuePill>{s.reminder.breakAfterMin} phút</ValuePill>} />
        <DottedLine />
        <Row
          label="Rung nhắc trên đệm"
          sub="Tắt khi con không học"
          right={<Toggle value={s.reminder.vibrate} onChange={(v) => save("reminder.vibrate", v)} />}
        />
      </Card>

      {/* Thông báo, đệm, tài khoản */}
      <Card style={{ paddingVertical: 2 }}>
        <Row
          label="Thông báo và giờ yên lặng"
          sub={s.notify.quiet ? "Yên lặng 21:30 – 6:30" : "Giờ yên lặng đang tắt"}
          onPress={() => setShowNotify((v) => !v)}
          right={<Ionicons name={showNotify ? "chevron-down" : "chevron-forward"} size={20} color={colors.muted} />}
        />
        {showNotify && (
          <View style={styles.sub}>
            <Row label={`Báo khi đệm đã nhắc ${ALERT_AFTER_BUZZES} lần`} right={<Toggle value={s.notify.secondBuzz} onChange={(v) => save("notify.secondBuzz", v)} />} />
            <Row label="Báo cáo cuối tuần" right={<Toggle value={s.notify.weekly} onChange={(v) => save("notify.weekly", v)} />} />
            <Row label="Giờ yên lặng 21:30 – 6:30" right={<Toggle value={s.notify.quiet} onChange={(v) => save("notify.quiet", v)} />} />
          </View>
        )}
        <DottedLine />
        <Row
          label="Đệm và kết nối"
          sub={pad ? `${pad.id} · ${pad.wifi || "chưa rõ Wi-Fi"}` : "Chưa ghép đệm"}
          onPress={() => navigation.navigate("Device")}
          right={
            <View style={styles.inline}>
              {pad && (
                <View style={styles.inline}>
                  <View style={[styles.dot, { backgroundColor: online ? colors.green : "#B8B2CF" }]} />
                  <Text style={text(13, "bold", online ? colors.greenText : colors.muted)}>{online ? "Online" : "Offline"}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </View>
          }
        />
        <DottedLine />
        <Row
          label="Tài khoản và hồ sơ"
          sub="Tên bố mẹ, ghép đệm, chế độ tự quản"
          onPress={() => setShowMore((v) => !v)}
          right={<Ionicons name={showMore ? "chevron-down" : "chevron-forward"} size={20} color={colors.muted} />}
        />
        {showMore && (
          <View style={styles.sub}>
            {moreRows.map((row, i) => (
              <Fragment key={row.label}>
                {i > 0 && <DottedLine />}
                <Row label={row.label} sub={row.sub} onPress={row.onPress} right={<Ionicons name="chevron-forward" size={18} color={colors.muted} />} />
              </Fragment>
            ))}
          </View>
        )}
        <DottedLine />
        <Row label={<Text style={text(15, "bold", colors.coral)}>Đăng xuất</Text>} sub={auth.currentUser?.email} onPress={() => signOut(auth)} />
      </Card>

      <EditModal
        visible={editingName}
        title="Tên hiển thị"
        fields={[{ key: "name", label: "Tên bố mẹ", value: profile?.parentName ?? "", placeholder: "vd. mẹ Linh" }]}
        onSave={async (v) => { await updateProfile(uid, { parentName: v.name.trim() }); return null; }}
        onClose={() => setEditingName(false)}
      />
    </Screen>
  );
}

// Một dòng cài đặt: nhãn (+ dòng phụ) bên trái, công tắc / ô giá trị / mũi tên bên phải
function Row({ label, sub, right, onPress }) {
  const body = (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        {typeof label === "string" ? <Text style={text(15, "bold")}>{label}</Text> : label}
        {sub ? <Text style={text(12, "medium", colors.muted)}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  profile: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, paddingHorizontal: 14 },
  addKid: { alignItems: "center", gap: 3 },
  addKidPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: colors.pill, overflow: "hidden" },
  timetable: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  slider: { height: 26, justifyContent: "center" },
  sliderTrack: { height: 12, borderRadius: 6, backgroundColor: "#EDE7FF", overflow: "hidden" },
  thumb: {
    position: "absolute", top: 0, width: 26, height: 26, marginLeft: -13, borderRadius: 13, backgroundColor: "#FFFFFF",
    boxShadow: "0px 0px 0px 3px #8E6BFF, 0px 3px 6px rgba(0,0,0,0.2)",
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  sub: { paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: colors.pill, marginBottom: 6 },
});
