// Các mảnh giao diện dùng lại ở nhiều màn (lấy số đo từ design/html)
import { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, Modal, KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors, text } from "../theme";

// Khung màn hình cuộn được: lề 20, cách mép trên 24 (cộng thêm phần tai thỏ)
export function Screen({ children, gap = 14, bg = colors.cream, scroll = true, style }) {
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: insets.top + 24, paddingHorizontal: 20, paddingBottom: 24, gap };
  if (!scroll) {
    return <View style={[{ flex: 1, backgroundColor: bg }, padding, style]}>{children}</View>;
  }
  return (
    <ScrollView style={{ flex: 1, backgroundColor: bg }} contentContainerStyle={[padding, { flexGrow: 1 }, style]}>
      {children}
    </ScrollView>
  );
}

// Thẻ nền sáng có viền
export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// Công tắc bật/tắt 44×26 đúng như thiết kế (Switch có sẵn của RN trông khác nhau trên iOS/Android)
export function Toggle({ value, onChange, onColor = colors.teal, offColor = colors.inputBorder, knobColor = colors.card }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[styles.toggle, { backgroundColor: value ? onColor : offColor }]}
    >
      <View style={[styles.knob, { backgroundColor: knobColor }, value ? { right: 3 } : { left: 3 }]} />
    </Pressable>
  );
}

// Nút tròn quay lại + dòng chữ "Bước 2 / 4 ..."
export function BackHeader({ caption, onBack }) {
  return (
    <View style={styles.backRow}>
      <Pressable accessibilityLabel="Quay lại" onPress={onBack} style={styles.circleBtn}>
        <Ionicons name="chevron-back" size={18} color={colors.ink} />
      </Pressable>
      {caption ? <Text style={text(13, "regular", colors.muted)}>{caption}</Text> : null}
    </View>
  );
}

// Thanh chọn kiểu "Ngày | Tuần | Tháng". Màu truyền vào để dùng được cả trên nền sáng và nền tối.
export function Segmented({
  options, value, onChange,
  trackColor = colors.line, activeBg = colors.card, activeColor = colors.ink, inactiveColor = colors.body,
  radius = 14, innerRadius = 10,
}) {
  return (
    <View style={[styles.segTrack, { backgroundColor: trackColor, borderRadius: radius }]}>
      {options.map((opt) => {
        const active = opt === value;
        return (
          <Pressable
            key={opt}
            onPress={() => onChange(opt)}
            style={[styles.segItem, { borderRadius: innerRadius }, active && { backgroundColor: activeBg }]}
          >
            <Text style={text(13, active ? "semibold" : "regular", active ? activeColor : inactiveColor)}>{opt}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Nút chính màu rust (Hoàn tất, Tiếp tục...)
export function PrimaryButton({ title, onPress, style }) {
  return (
    <Pressable onPress={onPress} style={[styles.primary, style]}>
      <Text style={text(16, "semibold", colors.onRust)}>{title}</Text>
    </Pressable>
  );
}

// Chấm tròn xanh có dấu ✓
export function CheckDot({ size = 22, fontSize = 12 }) {
  return (
    <View style={[styles.check, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={text(fontSize, "regular", colors.card)}>✓</Text>
    </View>
  );
}

// Thanh tiến độ: percent từ 0 đến 100
export function ProgressBar({ percent, height = 8, track = colors.border, fill = colors.teal }) {
  return (
    <View style={{ height, backgroundColor: track, borderRadius: height / 2 }}>
      <View style={{ width: `${percent}%`, height, backgroundColor: fill, borderRadius: height / 2 }} />
    </View>
  );
}

// Hộp sửa nhanh nổi lên giữa màn hình. fields: [{ key, label, value, keyboardType?, placeholder? }]
// onSave nhận object { key: giá trị mới }; trả về chuỗi lỗi (nếu có) để hiện cho người dùng.
export function EditModal({ visible, title, fields, onSave, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Phần ruột chỉ tạo khi mở hộp → mỗi lần mở đều nạp lại giá trị hiện tại */}
      {visible && <EditModalBody title={title} fields={fields} onSave={onSave} onClose={onClose} />}
    </Modal>
  );
}

function EditModalBody({ title, fields, onSave, onClose }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, String(f.value ?? "")])));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const err = await onSave(values);
      if (err) setError(err);
      else onClose();
    } catch (e) {
      setError("Không lưu được: " + (e.code || e.message));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.modalBg} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.modalCard}>
          <Text style={text(17, "bold")}>{title}</Text>
          {fields.map((f) => (
            <View key={f.key} style={{ gap: 6 }}>
              <Text style={text(13, "semibold")}>{f.label}</Text>
              <TextInput
                style={styles.modalInput}
                value={values[f.key] ?? ""}
                onChangeText={(v) => setValues((cur) => ({ ...cur, [f.key]: v }))}
                keyboardType={f.keyboardType}
                placeholder={f.placeholder}
                placeholderTextColor={colors.faint}
              />
            </View>
          ))}
          {error ? <Text style={text(13, "regular", "#B42318")}>{error}</Text> : null}
          <View style={styles.modalBtns}>
            <Pressable style={[styles.modalBtn, styles.modalCancel]} onPress={onClose}>
              <Text style={text(15, "semibold")}>Hủy</Text>
            </Pressable>
            <Pressable style={[styles.modalBtn, { backgroundColor: colors.rust }]} onPress={save} disabled={saving}>
              <Text style={text(15, "semibold", colors.onRust)}>{saving ? "Đang lưu…" : "Lưu"}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
  );
}

// Màn trống: khi chưa có hồ sơ con / chưa ghép đệm
export function EmptyState({ icon = "cube-outline", title, message, actionLabel, onAction }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={48} color={colors.muted} />
      <Text style={[text(18, "bold"), { textAlign: "center" }]}>{title}</Text>
      {message ? <Text style={[text(14, "regular", colors.body), { textAlign: "center", lineHeight: 20 }]}>{message}</Text> : null}
      {actionLabel ? <PrimaryButton title={actionLabel} onPress={onAction} style={{ alignSelf: "stretch", marginTop: 8 }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  modalBg: { flex: 1, backgroundColor: "rgba(31,58,68,0.45)", justifyContent: "center", padding: 24 },
  modalCard: { backgroundColor: colors.cream, borderRadius: 24, padding: 20, gap: 14 },
  modalInput: {
    ...text(15), padding: 12, borderWidth: 1, borderColor: colors.inputBorder,
    borderRadius: 12, backgroundColor: colors.card,
  },
  modalBtns: { flexDirection: "row", gap: 10, marginTop: 4 },
  modalBtn: { flex: 1, padding: 13, borderRadius: 14, alignItems: "center" },
  modalCancel: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.inputBorder },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 12 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 14 },
  toggle: { width: 44, height: 26, borderRadius: 13 },
  knob: { position: "absolute", top: 3, width: 20, height: 20, borderRadius: 10 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  circleBtn: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  segTrack: { flexDirection: "row", padding: 4 },
  segItem: { flex: 1, padding: 8, alignItems: "center" },
  primary: { backgroundColor: colors.rust, padding: 16, borderRadius: 16, alignItems: "center" },
  check: { backgroundColor: colors.teal, alignItems: "center", justifyContent: "center" },
});
