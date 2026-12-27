import { View, Text, StyleSheet, Alert } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, text } from "../theme";
import { Screen, Card, Toggle, Segmented, EmptyState } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { updatePad } from "../data/actions";
import { formatClock } from "../data/stats";

// Chế độ nhiệt: chữ hiển thị ↔ giá trị lưu trong pads/{padId}.settings.tempMode
const MODES = [
  { label: "Tự động", value: "auto" },
  { label: "Làm mát", value: "cool" },
  { label: "Sưởi ấm", value: "heat" },
  { label: "Tắt", value: "off" },
];

// Câu mô tả bên cạnh nhiệt độ, theo chế độ đang chọn
function tempNote(mode, temp) {
  if (temp == null) return "chưa có số đo";
  if (mode === "off") return "mặt đệm · điều hòa đang tắt";
  if (mode === "cool") return "mặt đệm · đang làm mát về 26°C";
  if (mode === "heat") return "mặt đệm · đang sưởi ấm lên 31°C";
  return temp > 27.5 ? "mặt đệm · đang làm mát về 27°C" : "mặt đệm · giữ ở mức dễ chịu";
}

export default function DeviceScreen({ navigation }) {
  const { child, pad, online } = useFamily();

  if (!pad) {
    return (
      <Screen>
        <Text style={text(22, "bold")}>Đệm</Text>
        <EmptyState
          icon="hardware-chip-outline"
          title="Chưa ghép đôi đệm"
          message={child ? `Ghép đôi một đệm SmartPad cho ${child.name} để xem trạng thái.` : "Tạo hồ sơ con trước, sau đó ghép đôi đệm."}
          actionLabel={child ? "Ghép đôi đệm" : "Tạo hồ sơ con"}
          onAction={() => (child ? navigation.navigate("Pair", { childId: child.id }) : navigation.navigate("Profile", { mode: "new" }))}
        />
      </Screen>
    );
  }

  const settings = pad.settings ?? {};
  const mode = settings.tempMode ?? "auto";
  const integrations = settings.integrations ?? {};
  const temp = online ? pad.current?.temperature : null;
  const last = pad.lastSeen?.toMillis?.();
  const info = [
    { label: "Wi-Fi", value: online ? pad.wifi ?? "Mạnh" : "Mất kết nối" },
    { label: "Bluetooth", value: pad.bluetooth ?? "Sẵn sàng" },
    { label: "Firmware", value: pad.firmware ?? "—" },
  ];

  // Lưu cài đặt đệm, báo lỗi nếu không lưu được
  const save = (fields) => updatePad(pad.id, fields).catch((e) => Alert.alert("Không lưu được", e.code));

  return (
    <Screen>
      <Text style={text(22, "bold")}>Đệm của {child?.name ?? "con"}</Text>

      {/* Thông tin đệm */}
      <Card style={styles.infoCard}>
        <View style={styles.rowBetween}>
          <Text style={[text(15, "bold"), { flex: 1 }]}>{pad.model ?? "SmartPad"} · {pad.id}</Text>
          <Text style={[styles.badge, online ? styles.badgeOn : styles.badgeOff]}>{online ? "Đang kết nối" : "Offline"}</Text>
        </View>
        <View style={styles.infoRow}>
          {info.map((it) => (
            <View key={it.label} style={styles.infoTile}>
              <Text style={text(12, "regular", colors.muted)}>{it.label}</Text>
              <Text style={text(12, "semibold")}>{it.value}</Text>
            </View>
          ))}
        </View>
        {!online && last ? <Text style={text(12, "regular", colors.muted)}>Gửi dữ liệu lần cuối lúc {formatClock(last)}</Text> : null}
      </Card>

      {/* Điều hòa nhiệt độ (thẻ tối) — chỉ hiện khi đệm có tính năng nhiệt độ */}
      {(pad.features ?? []).includes("temperature") && (
        <View style={styles.tempCard}>
          <View style={styles.rowBetween}>
            <Text style={text(15, "bold", colors.cream)}>Điều hòa nhiệt độ</Text>
            <Text style={styles.proBadge}>BẢN PRO</Text>
          </View>
          <View style={styles.tempRow}>
            <Text style={[text(40, "bold", colors.cream), { lineHeight: 44 }]}>{temp != null ? `${Math.round(temp)}°C` : "—"}</Text>
            <Text style={[text(13, "regular", colors.inkText), { paddingBottom: 4, flex: 1 }]}>{tempNote(mode, temp)}</Text>
          </View>
          <Segmented
            options={MODES.map((m) => m.label)}
            value={MODES.find((m) => m.value === mode)?.label}
            onChange={(label) => save({ "settings.tempMode": MODES.find((m) => m.label === label).value })}
            trackColor={colors.inkSoft}
            activeBg={colors.cream}
            activeColor={colors.ink}
            inactiveColor={colors.inkText}
            radius={12}
            innerRadius={9}
          />
          <Text style={text(12, "regular", colors.sage)}>Tự ngắt khi quá nhiệt hoặc khi không có người ngồi 5 phút</Text>
        </View>
      )}

      {/* Hệ sinh thái học tập */}
      <Text style={text(14, "semibold")}>Hệ sinh thái học tập</Text>
      <Card style={styles.listCard}>
        <View style={[styles.appRow, styles.divider]}>
          <View style={[styles.appIcon, { backgroundColor: colors.skySoft }]}>
            <MaterialCommunityIcons name="robot-outline" size={20} color={colors.navy} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={text(14, "semibold")}>Robot Vika</Text>
            <Text style={text(12, "regular", colors.muted)}>Vika nhắc nghỉ bằng giọng nói</Text>
          </View>
          <Toggle value={integrations.vika ?? true} onChange={(v) => save({ "settings.integrations.vika": v })} />
        </View>
        <View style={styles.appRow}>
          <View style={[styles.appIcon, { backgroundColor: colors.blush }]}>
            <Ionicons name="chatbox-outline" size={20} color={colors.rustDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={text(14, "semibold")}>VocaMate AI</Text>
            <Text style={text(12, "regular", colors.muted)}>Gộp giờ học vào báo cáo chung</Text>
          </View>
          <Toggle value={integrations.voca ?? false} onChange={(v) => save({ "settings.integrations.voca": v })} />
        </View>
      </Card>

      {/* Cam kết riêng tư */}
      <View style={styles.privacy}>
        <Ionicons name="lock-closed-outline" size={18} color={colors.tealDark} />
        <Text style={[text(12, "regular", colors.tealDark), { flex: 1, lineHeight: 18 }]}>
          Đệm không có camera, không ghi âm. Dữ liệu tư thế được mã hóa và chỉ bạn xem được.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  infoCard: { paddingHorizontal: 16, gap: 10 },
  badge: { ...text(12, "semibold"), paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, overflow: "hidden" },
  badgeOn: { backgroundColor: colors.mintSoft, color: colors.tealDark },
  badgeOff: { backgroundColor: colors.blush, color: colors.rustDark },
  infoRow: { flexDirection: "row", gap: 8 },
  infoTile: { flex: 1, backgroundColor: colors.paper, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10 },
  tempCard: { backgroundColor: colors.ink, borderRadius: 22, padding: 16, gap: 12 },
  proBadge: {
    ...text(11, "bold", colors.ink), backgroundColor: colors.rustSoft,
    paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, overflow: "hidden",
  },
  tempRow: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  listCard: { paddingVertical: 4, paddingHorizontal: 16 },
  appRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  appIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  privacy: {
    backgroundColor: colors.mintSoft, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14,
    flexDirection: "row", gap: 10, alignItems: "flex-start",
  },
});
