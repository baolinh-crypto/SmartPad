import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase";
import { colors, text } from "../theme";
import { Screen, Card, Toggle, EditModal } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { updateChild, updateProfile } from "../data/actions";
import { parseTime } from "../data/stats";

// Màn Cài đặt = "Lịch học & cài đặt" trong thiết kế (design/html/Schedule.html).
// Mọi thay đổi lưu ngay vào users/{uid}/children/{childId}.settings; đệm đọc cài đặt này.
const DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const SENSITIVITY = [
  { label: "Thấp", percent: 25 },
  { label: "Vừa", percent: 50 },
  { label: "Cao", percent: 75 },
];
// Các mức chọn khi bấm vào dòng (bấm lần nữa sang mức tiếp theo)
const FIRST_BUZZ = [1, 2, 3, 5];
const BREAK_AFTER = [20, 30, 40, 50, 60];
const LATE_ALERT = [5, 10, 15, 20];

const nextOf = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
const isTime = (s) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s);

export default function SettingsScreen({ navigation }) {
  const { uid, profile, kids, child } = useFamily();
  const [modal, setModal] = useState(null); // "time" | "name" | null
  const s = childSettings(child);

  // Lưu 1 trường cài đặt của con, báo lỗi nếu không lưu được
  function save(path, value) {
    if (!child) return Alert.alert("Chưa có hồ sơ con", "Tạo hồ sơ con trước khi cài đặt.");
    updateChild(uid, child.id, { [`settings.${path}`]: value }).catch((e) => Alert.alert("Không lưu được", e.code));
  }

  const toggleDay = (d) => save("schedule.days", s.schedule.days.includes(d) ? s.schedule.days.filter((x) => x !== d) : [...s.schedule.days, d]);
  const sens = SENSITIVITY[s.reminder.sensitivity] ?? SENSITIVITY[1];

  function switchChild() {
    const i = kids.findIndex((k) => k.id === child?.id);
    const next = kids[(i + 1) % kids.length];
    updateProfile(uid, { activeChildId: next.id });
  }

  async function saveTime(v) {
    if (!isTime(v.start) || !isTime(v.end)) return "Nhập giờ dạng HH:MM, vd. 19:30";
    if (parseTime(v.end) <= parseTime(v.start)) return "Giờ kết thúc phải sau giờ bắt đầu.";
    const pad2 = (t) => t.padStart(5, "0");
    await updateChild(uid, child.id, { "settings.schedule.start": pad2(v.start), "settings.schedule.end": pad2(v.end) });
    return null;
  }

  return (
    <Screen>
      <Text style={text(22, "bold")}>Cài đặt</Text>

      {/* Lịch học */}
      <View style={styles.rowBetween}>
        <Text style={text(14, "semibold")}>Lịch học của {child?.name ?? "con"}</Text>
        <Text style={styles.premium}>PREMIUM</Text>
      </View>
      <Card style={styles.card}>
        <View style={styles.dayRow}>
          {DAYS.map((d) => {
            const on = s.schedule.days.includes(d);
            return (
              <Pressable key={d} onPress={() => toggleDay(d)} style={[styles.day, on ? styles.dayOn : styles.dayOff]}>
                <Text style={text(12, on ? "semibold" : "regular", on ? colors.cream : colors.body)}>{d}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.timeRow}>
          <TimeBox label="Bắt đầu" value={s.schedule.start} onPress={() => child && setModal("time")} />
          <TimeBox label="Kết thúc" value={s.schedule.end} onPress={() => child && setModal("time")} />
        </View>
        <Pressable style={styles.rowBetween} onPress={() => save("schedule.lateAlertMin", nextOf(LATE_ALERT, s.schedule.lateAlertMin))}>
          <Text style={text(13)}>Báo nếu con chưa ngồi vào bàn sau</Text>
          <Text style={text(13, "bold", colors.rust)}>{s.schedule.lateAlertMin} phút</Text>
        </Pressable>
      </Card>

      {/* Cách nhắc */}
      <Text style={text(14, "semibold")}>Cách nhắc</Text>
      <Card style={[styles.card, { gap: 14 }]}>
        <Pressable style={{ gap: 8 }} onPress={() => save("reminder.sensitivity", (s.reminder.sensitivity + 1) % SENSITIVITY.length)}>
          <View style={styles.rowBetween}>
            <Text style={text(13)}>Độ nhạy khi ngồi lệch</Text>
            <Text style={text(13, "semibold")}>{sens.label}</Text>
          </View>
          <View style={styles.slider}>
            <View style={[styles.sliderFill, { width: `${sens.percent}%` }]} />
            <View style={[styles.sliderThumb, { left: `${sens.percent}%` }]} />
          </View>
        </Pressable>
        <ValueRow label="Chờ trước khi rung lần 1" value={`${s.reminder.firstBuzzMin} phút`} onPress={() => save("reminder.firstBuzzMin", nextOf(FIRST_BUZZ, s.reminder.firstBuzzMin))} />
        <ValueRow label="Nhắc nghỉ sau khi ngồi liên tục" value={`${s.reminder.breakAfterMin} phút`} onPress={() => save("reminder.breakAfterMin", nextOf(BREAK_AFTER, s.reminder.breakAfterMin))} />
      </Card>
      <Text style={[text(11, "regular", colors.faint), { marginTop: -6 }]}>Bấm vào một dòng để đổi giá trị.</Text>

      {/* Thông báo */}
      <Text style={text(14, "semibold")}>Thông báo</Text>
      <Card style={styles.listCard}>
        <ToggleRow label="Báo khi rung lần 2" value={s.notify.secondBuzz} onChange={(v) => save("notify.secondBuzz", v)} />
        <ToggleRow label="Báo cáo cuối tuần" value={s.notify.weekly} onChange={(v) => save("notify.weekly", v)} />
        <ToggleRow label="Giờ yên lặng 21:30–6:30" value={s.notify.quiet} onChange={(v) => save("notify.quiet", v)} last />
      </Card>

      {/* Phần thêm (không có trong thiết kế): lối vào các màn khác + đăng xuất */}
      <Text style={text(14, "semibold")}>Tài khoản & thiết bị</Text>
      <Card style={styles.listCard}>
        <LinkRow icon="person-circle-outline" label="Tên hiển thị" value={profile?.parentName || "Chưa đặt"} onPress={() => setModal("name")} />
        {kids.length > 1 && (
          <LinkRow icon="swap-horizontal-outline" label="Đang xem hồ sơ" value={child?.name} onPress={switchChild} />
        )}
        <LinkRow icon="hardware-chip-outline" label="Đệm, nhiệt độ & kết nối" value={child?.padId ?? "Chưa ghép"} onPress={() => navigation.navigate("Device")} />
        <LinkRow icon="person-outline" label="Hồ sơ con & nhóm tuổi" onPress={() => navigation.navigate("Profile", { mode: child ? "edit" : "new" })} />
        <LinkRow icon="add-circle-outline" label={child && !child.padId ? "Ghép đôi đệm cho " + child.name : "Thêm con / ghép đệm mới"} onPress={() => (child && !child.padId ? navigation.navigate("Pair", { childId: child.id }) : navigation.navigate("Profile", { mode: "new" }))} />
        <LinkRow icon="school-outline" label="Xem thử chế độ tự quản (12–17 tuổi)" onPress={() => navigation.navigate("Teen")} last />
      </Card>

      <Text style={text(12, "regular", colors.muted)}>Đang đăng nhập: {auth.currentUser?.email}</Text>
      <Pressable style={styles.logout} onPress={() => signOut(auth)}>
        <Text style={text(15, "semibold", colors.rust)}>Đăng xuất</Text>
      </Pressable>

      <EditModal
        visible={modal === "time"}
        title="Giờ học"
        fields={[
          { key: "start", label: "Bắt đầu (HH:MM)", value: s.schedule.start, keyboardType: "numbers-and-punctuation" },
          { key: "end", label: "Kết thúc (HH:MM)", value: s.schedule.end, keyboardType: "numbers-and-punctuation" },
        ]}
        onSave={saveTime}
        onClose={() => setModal(null)}
      />
      <EditModal
        visible={modal === "name"}
        title="Tên hiển thị"
        fields={[{ key: "name", label: "Tên trong lời chào", value: profile?.parentName ?? "", placeholder: "vd. mẹ Linh" }]}
        onSave={async (v) => { await updateProfile(uid, { parentName: v.name.trim() }); return null; }}
        onClose={() => setModal(null)}
      />
    </Screen>
  );
}

function TimeBox({ label, value, onPress }) {
  return (
    <Pressable style={styles.timeBox} onPress={onPress}>
      <Text style={text(11, "regular", colors.muted)}>{label}</Text>
      <Text style={text(18, "bold")}>{value}</Text>
    </Pressable>
  );
}

function ValueRow({ label, value, onPress }) {
  return (
    <Pressable style={styles.rowBetween} onPress={onPress}>
      <Text style={text(13)}>{label}</Text>
      <Text style={text(13, "semibold")}>{value}</Text>
    </Pressable>
  );
}

function ToggleRow({ label, value, onChange, last }) {
  return (
    <View style={[styles.listRow, !last && styles.divider]}>
      <Text style={[text(13), { flex: 1 }]}>{label}</Text>
      <Toggle value={value} onChange={onChange} />
    </View>
  );
}

function LinkRow({ icon, label, value, onPress, last }) {
  return (
    <Pressable style={[styles.listRow, !last && styles.divider]} onPress={onPress}>
      <Ionicons name={icon} size={20} color={colors.ink} />
      <Text style={[text(13), { flex: 1 }]}>{label}</Text>
      {value ? <Text style={text(13, "regular", colors.muted)}>{value}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  premium: {
    ...text(11, "bold", colors.rustDark), backgroundColor: colors.blush,
    paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, overflow: "hidden",
  },
  card: { borderRadius: 20, gap: 12 },
  dayRow: { flexDirection: "row", gap: 6 },
  day: { flex: 1, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: colors.ink },
  dayOff: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  timeRow: { flexDirection: "row", gap: 10 },
  timeBox: { flex: 1, backgroundColor: colors.sand, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  slider: { height: 6, backgroundColor: colors.line, borderRadius: 3, justifyContent: "center" },
  sliderFill: { height: 6, backgroundColor: colors.teal, borderRadius: 3 },
  sliderThumb: {
    position: "absolute", width: 20, height: 20, marginLeft: -10, borderRadius: 10,
    backgroundColor: colors.card, borderWidth: 2, borderColor: colors.teal,
  },
  listCard: { borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  logout: {
    borderWidth: 1, borderColor: colors.rustSoft, padding: 14, borderRadius: 14,
    alignItems: "center", backgroundColor: colors.card,
  },
});
