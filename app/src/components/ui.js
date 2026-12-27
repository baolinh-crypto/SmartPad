// Các mảnh giao diện dùng chung — BẢN 2 (kiểu game, 3D mềm). Số đo lấy từ design/v2/html.
import { memo, useId, useMemo, useState } from "react";
import {
  View, Text, TextInput, Pressable, ScrollView, Modal, KeyboardAvoidingView, Platform,
  StyleSheet, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { SvgXml, Defs, Pattern, Circle, Rect, RadialGradient, LinearGradient as SvgGradient, Stop, Text as SvgText, Line } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts, text, display, shadows } from "../theme";
import { SVGS } from "../art/svgs";
import { useOptionalFamily } from "../data/FamilyContext";
import { childSkins, skinById, DEFAULT_SKIN } from "../data/skins";

// Mỗi hình SVG cần tên gradient (id) riêng: nếu hai hình trùng id, hình sau có thể lấy nhầm màu của hình trước
// (nhất là trên web, khi màn cũ còn ẩn phía sau). useId của React cho mỗi chỗ dùng một mã riêng.
export function useSvgId(prefix) {
  return prefix + useId().replace(/[^a-zA-Z0-9]/g, "");
}

// ---------------------------------------------------------------------------
// Hình vẽ 3D (mascot, hình trang trí): <Art name="deco-star" size={24} />
// ---------------------------------------------------------------------------
export const Art = memo(function Art({ name, size = 40, rotate = 0, style }) {
  const uid = useSvgId("a");
  const xml = useMemo(
    () => SVGS[name]?.replace(/id="/g, `id="${uid}`).replace(/url\(#/g, `url(#${uid}`),
    [name, uid]
  );
  if (!xml) return null;
  return (
    <View pointerEvents="none" style={[{ width: size, height: size }, rotate ? { transform: [{ rotate: `${rotate}deg` }] } : null, style]}>
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
});

// ---------------------------------------------------------------------------
// Nền màn hình: chuyển màu dọc + chấm bi hồng/vàng + vài hình trang trí mờ phía sau.
// Màu nền đổi theo vỏ đệm con đang dùng (màn Bộ sưu tập vỏ đệm).
// decos: [[tên, left, top, size, rotate?], ...] theo toạ độ trong khung 390 của thiết kế
// ---------------------------------------------------------------------------
function useActiveSkin() {
  const family = useOptionalFamily();
  return family?.child ? childSkins(family.child).active : DEFAULT_SKIN;
}

// bg: 3 màu nền riêng (vd. màn Premium vàng → hồng → tím); bỏ trống thì theo vỏ đệm
export const PREMIUM_BG = ["#FFF0BF", "#FFD7EA", "#E2D3FF"];

export function Background({ decos = [], bg }) {
  const skin = skinById(useActiveSkin());
  const dots = useSvgId("dots");
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={bg ?? skin.bg} locations={bg ? [0, 0.5, 1] : [0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id={dots} width="38" height="38" patternUnits="userSpaceOnUse">
            <Circle cx="9.5" cy="9.5" r="2.8" fill="rgba(255,79,139,0.26)" />
            <Circle cx="28.5" cy="28.5" r="2.8" fill="rgba(255,184,0,0.36)" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${dots})`} />
      </Svg>
      {decos.map(([name, left, top, size, rotate], i) => (
        <Art key={i} name={name} size={size} rotate={rotate} style={{ position: "absolute", left, top }} />
      ))}
    </View>
  );
}

// Khung màn hình cuộn được. tabBar: chừa chỗ cho thanh tab nổi ở dưới.
export function Screen({ children, gap = 14, decos, scroll = true, tabBar = true, style, bg }) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + 16,
    paddingHorizontal: 18,
    paddingBottom: insets.bottom + (tabBar ? 104 : 24),
    gap,
  };
  return (
    <View style={{ flex: 1 }}>
      <Background decos={decos} bg={bg} />
      {scroll ? (
        <ScrollView contentContainerStyle={[padding, { flexGrow: 1 }, style]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, padding, style]}>{children}</View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Chữ tiêu đề chuyển màu hồng → tím → xanh (vẽ bằng SVG vì RN không có background-clip: text)
// ---------------------------------------------------------------------------
// premium: dải màu vàng đậm → hồng → tím của các màn Premium. center: căn giữa.
const TITLE_STOPS = { normal: ["#E8346F", "#6C3BFF", "#1689C4"], premium: ["#B76E00", "#E8346F", "#7A3BFF"] };

export function GradientTitle({ children, size = 32, premium, center }) {
  const height = Math.round(size * 1.45);
  const id = useSvgId("title");
  const stops = premium ? TITLE_STOPS.premium : TITLE_STOPS.normal;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={String(children)} style={{ height }}>
    <Svg width="100%" height={height}>
      <Defs>
        <SvgGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={stops[0]} />
          <Stop offset={premium ? "0.6" : "0.55"} stopColor={stops[1]} />
          <Stop offset="1" stopColor={stops[2]} />
        </SvgGradient>
      </Defs>
      <SvgText
        x={center ? "50%" : "0"}
        textAnchor={center ? "middle" : "start"}
        y={Math.round(size * 1.1)}
        fontSize={size}
        fontFamily={fonts.display}
        fill={`url(#${id})`}
      >
        {children}
      </SvgText>
    </Svg>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Thẻ: nền trắng, viền 2px trắng, bo 28, bóng tím nhạt. colors → nền chuyển màu.
// ---------------------------------------------------------------------------
export function Card({ children, style, colors: grad, start, end }) {
  if (grad) {
    return (
      <LinearGradient colors={grad} start={start ?? { x: 0, y: 0 }} end={end ?? { x: 0, y: 1 }} style={[styles.card, style]}>
        {children}
      </LinearGradient>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

// Thẻ tím đậm nổi bật (Kho sao, Nhiệm vụ, AI phân tích)
export function PurpleCard({ children, style }) {
  return (
    <LinearGradient
      colors={["#B39FFF", "#6C4DFF", "#5432E0"]}
      locations={[0, 0.55, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.purpleCard, style]}
    >
      {children}
    </LinearGradient>
  );
}

// ---------------------------------------------------------------------------
// Nút "kẹo": gradient dọc, dải sáng mép trên, cạnh dưới đậm 6px. Bấm thì lún xuống.
// ---------------------------------------------------------------------------
const CANDY = {
  purple: { colors: ["#A48FFF", "#6C4DFF", "#5937EC"], edge: "#4528C9", glow: "rgba(74,47,208,0.38)", text: "#FFFFFF" },
  yellow: { colors: ["#FFE68A", "#FFC72C", "#F7B200"], edge: "#D49400", glow: "rgba(212,148,0,0.35)", text: colors.ink },
  pink: { colors: ["#FFA3C2", "#FF5C8A", "#EE3F73"], edge: "#C42A5B", glow: "rgba(196,42,91,0.35)", text: "#FFFFFF" },
  white: { colors: ["#FFFFFF", "#F8F5FF", "#F3EEFF"], edge: "#CFC3F7", glow: "rgba(108,77,255,0.18)", text: colors.ink },
};

export function CandyButton({ title, onPress, variant = "purple", height = 52, fontSize = 18, edge = 6, style, disabled, loading, icon }) {
  const c = CANDY[variant] ?? CANDY.purple;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          borderRadius: 20,
          marginBottom: edge,
          boxShadow: `0px ${pressed ? 2 : edge}px 0px ${c.edge}, 0px ${pressed ? 6 : 12}px 20px ${c.glow}`,
          transform: [{ translateY: pressed ? edge - 2 : 0 }],
          opacity: disabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      <LinearGradient colors={c.colors} locations={[0, 0.55, 1]} style={[styles.candy, { height }]}>
        <View style={styles.candyShine} />
        {loading ? (
          <ActivityIndicator color={c.text} />
        ) : (
          <>
            {icon}
            <Text style={[display(fontSize, c.text), { lineHeight: undefined }]} numberOfLines={1}>{title}</Text>
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

// Tên cũ: các màn chưa có bản 2 vẫn gọi PrimaryButton
export function PrimaryButton({ title, onPress, style, disabled }) {
  return <CandyButton title={title} onPress={onPress} style={style} disabled={disabled} />;
}

// ---------------------------------------------------------------------------
// Quả cầu bóng (chấm trạng thái, ô ngày trong chuỗi). tone: red | pink | green | cyan | yellow | purple | grey
// ---------------------------------------------------------------------------
const SPHERES = {
  red: ["#FFC2CB", "#FF5C70", "#D62E46"],
  pink: ["#FFE4E8", "#FFA3B2", "#F07A8E"],
  green: ["#C6F7D2", "#2DBE60", "#1B8C45"],
  cyan: ["#D2F4FF", "#2EC4F0", "#1489B8"],
  yellow: ["#FFF6B0", "#FFC72C", "#F09400"],
  purple: ["#E1D8FF", "#8E6BFF", "#5937EC"],
  grey: ["#FBFAFF", "#DCD6EE", "#BDB5D6"],
};

export function Sphere({ size = 34, tone = "green", children, style }) {
  const t = SPHERES[tone] ?? SPHERES.green;
  const id = useSvgId("ball");
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, boxShadow: "0px 4px 8px rgba(0,0,0,0.12)", alignItems: "center", justifyContent: "center" }, style]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={id} cx="34%" cy="28%" r="75%">
            <Stop offset="0" stopColor={t[0]} />
            <Stop offset="0.55" stopColor={t[1]} />
            <Stop offset="1" stopColor={t[2]} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

// Ảnh đại diện tròn có mascot (đầu Trang chủ, thẻ hồ sơ trong Cài đặt)
export function Avatar({ size = 62, mascot = "mascot-gau-mat" }) {
  const id = useSvgId("av");
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, boxShadow: "0px 0px 0px 3px #FFFFFF, 0px 6px 14px rgba(245,160,74,0.4)" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={id} cx="35%" cy="30%" r="75%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#FFE3BD" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
      <Art name={mascot} size={size * 0.9} style={{ position: "absolute", left: size * 0.05, top: size * 0.05 }} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Viên thông tin "86 sao", "5 ngày", "Online" ở đầu Trang chủ
// ---------------------------------------------------------------------------
export function StatChip({ icon, label, tint = "#FFF5D1" }) {
  return (
    <LinearGradient colors={["#FFFFFF", tint]} style={styles.chip}>
      {icon}
      <Text style={text(14, "bold")}>{label}</Text>
    </LinearGradient>
  );
}

// Ô giá trị nền tím nhạt: "Vừa", "40 phút", "19:00 – 21:00"
export function ValuePill({ children, onPress }) {
  const body = <Text style={[styles.pill, text(14, "bold", colors.purpleDark)]}>{children}</Text>;
  return onPress ? <Pressable onPress={onPress} hitSlop={8}>{body}</Pressable> : body;
}

// Thanh tiến độ bo tròn có dải sáng. percent: 0–100. tone: green | yellow | purple | red | orange | cyan | lilac
const BARS = {
  green: ["#B8F5C8", "#2DBE60", "#1E9A4C"],
  yellow: ["#FFE68A", "#FFC72C", "#F5A800"],
  purple: ["#C9B8FF", "#8E6BFF", "#6C4DFF"],
  red: ["#FFA3B2", "#FF7A8A", "#FF5C70"],
  orange: ["#FFD6A8", "#FFAE5E", "#FF8A1F"],
  cyan: ["#A6ECFF", "#5DD5F5", "#2EC4F0"],
  lilac: ["#D8CCFF", "#B39FFF", "#8E6BFF"],
};
export function ProgressBar({ percent, height = 12, tone = "green", track = "#EDE7FF" }) {
  const p = Math.max(0, Math.min(100, percent || 0));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: "hidden", boxShadow: "inset 0px 2px 3px rgba(42,35,80,0.15)" }}>
      {p > 0 && (
        <LinearGradient colors={BARS[tone] ?? BARS.green} locations={[0, 0.6, 1]} style={{ width: `${p}%`, height, borderRadius: height / 2 }}>
          <View style={{ position: "absolute", top: 2, left: height / 2, right: height / 2, height: 2, borderRadius: 1, backgroundColor: "rgba(255,255,255,0.55)" }} />
        </LinearGradient>
      )}
    </View>
  );
}

// Công tắc 50×30, bật = viên kẹo xanh lá
export function Toggle({ value, onChange, disabled }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      onPress={() => onChange(!value)}
      disabled={disabled}
      hitSlop={6}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <LinearGradient colors={value ? ["#5DD88A", "#1E9A4C"] : ["#E6E0F7", "#D6CEF0"]} style={styles.toggle}>
        <View style={[styles.knob, value ? { right: 3 } : { left: 3 }]} />
      </LinearGradient>
    </Pressable>
  );
}

// Đường chấm giữa các dòng (border dotted của RN không ổn định trên Android → vẽ bằng SVG)
export function DottedLine({ color = colors.dotLine }) {
  return (
    <Svg width="100%" height={2}>
      <Line x1="1" y1="1" x2="100%" y2="1" stroke={color} strokeWidth={2} strokeDasharray="0.1 5" strokeLinecap="round" />
    </Svg>
  );
}

// Nhóm nút chọn kiểu "Tuần | Tháng" (nút đang chọn là viên kẹo tím)
export function Segmented({ options, value, onChange }) {
  return (
    <View style={styles.segTrack}>
      {options.map((opt) => {
        const active = opt === value;
        return (
          <Pressable key={opt} onPress={() => onChange(opt)} accessibilityState={{ selected: active }}>
            {active ? (
              <LinearGradient colors={CANDY.purple.colors} locations={[0, 0.55, 1]} style={[styles.segItem, { boxShadow: "0px 3px 0px #4528C9" }]}>
                <Text style={text(13, "bold", "#FFFFFF")}>{opt}</Text>
              </LinearGradient>
            ) : (
              <View style={styles.segItem}>
                <Text style={text(13, "bold", colors.muted)}>{opt}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// Nút lọc tròn ("Tất cả", "Ngồi lệch"...)
export function FilterChip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityState={{ selected: active }}>
      {active ? (
        <LinearGradient colors={CANDY.purple.colors} locations={[0, 0.55, 1]} style={[styles.filter, { boxShadow: "0px 4px 0px #4528C9" }]}>
          <Text style={text(13, "bold", "#FFFFFF")}>{label}</Text>
        </LinearGradient>
      ) : (
        <LinearGradient colors={["#FFFFFF", "#F3EEFF"]} style={[styles.filter, { boxShadow: "0px 4px 0px #D8CEF8" }]}>
          <Text style={text(13, "bold")}>{label}</Text>
        </LinearGradient>
      )}
    </Pressable>
  );
}

// Nút tròn quay lại + dòng chữ "Bước 2 / 4 ..."
export function BackHeader({ caption, onBack }) {
  return (
    <View style={styles.backRow}>
      <Pressable accessibilityLabel="Quay lại" onPress={onBack} style={styles.circleBtn}>
        <Ionicons name="chevron-back" size={20} color={colors.ink} />
      </Pressable>
      {caption ? <Text style={text(13, "semibold", colors.muted)}>{caption}</Text> : null}
    </View>
  );
}

// Dấu ✓ trong quả cầu xanh
export function CheckDot({ size = 22 }) {
  return (
    <Sphere size={size} tone="green">
      <Ionicons name="checkmark" size={size * 0.55} color="#FFFFFF" />
    </Sphere>
  );
}

// ---------------------------------------------------------------------------
// Hộp sửa nhanh nổi lên giữa màn hình. fields: [{ key, label, value, keyboardType?, placeholder? }]
// onSave nhận object { key: giá trị mới }; trả về chuỗi lỗi (nếu có) để hiện cho người dùng.
// ---------------------------------------------------------------------------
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
      <View style={[styles.card, { gap: 14, padding: 20 }]}>
        <Text style={display(22)}>{title}</Text>
        {fields.map((f) => (
          <Field
            key={f.key}
            label={f.label}
            value={values[f.key] ?? ""}
            onChangeText={(v) => setValues((cur) => ({ ...cur, [f.key]: v }))}
            keyboardType={f.keyboardType}
            placeholder={f.placeholder}
          />
        ))}
        {error ? <Text style={text(13, "semibold", colors.coral)}>{error}</Text> : null}
        <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
          <CandyButton title="Hủy" variant="white" onPress={onClose} height={46} fontSize={16} style={{ flex: 1 }} />
          <CandyButton title="Lưu" onPress={save} loading={saving} height={46} fontSize={16} style={{ flex: 1 }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// Ô nhập: nền tím rất nhạt, viền 2px, bo 16, cao 50
export function Field({ label, style, ...inputProps }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <Text style={text(14, "bold")}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor={colors.faint} {...inputProps} />
    </View>
  );
}

// Màn trống: khi chưa có hồ sơ con / chưa ghép đệm
// ---------------------------------------------------------------------------
// Thẻ vàng mời mở Premium (màn Thống kê): vương miện + dòng nhỏ + tiêu đề + mô tả + mũi tên
// ---------------------------------------------------------------------------
export function PremiumPromo({ kicker, title, sub, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${kicker}. ${title}`}>
      <LinearGradient
        colors={["#FFF6D6", "#FFE08A", "#FFC94A"]}
        locations={[0, 0.6, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.promo}
      >
        <Art name="deco-crown" size={58} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={text(12, "bold", "#7A5200")}>{kicker}</Text>
          <Text style={display(19)}>{title}</Text>
          <Text style={[text(13, "medium", "#5C4200"), { lineHeight: 18 }]}>{sub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </LinearGradient>
    </Pressable>
  );
}

// Nhãn nhỏ "PREMIUM" màu vàng
export function PremiumTag({ label = "PREMIUM" }) {
  return (
    <LinearGradient colors={["#FFE68A", "#FFC72C"]} style={styles.premiumTag}>
      <Text style={[text(11, "bold"), { letterSpacing: 0.3 }]}>{label}</Text>
    </LinearGradient>
  );
}

export function EmptyState({ title, message, actionLabel, onAction, mascot = "mascot-gau-mat" }) {
  return (
    <View style={styles.empty}>
      <Art name={mascot} size={120} />
      <Text style={[display(24), { textAlign: "center" }]}>{title}</Text>
      {message ? <Text style={[text(15, "medium", colors.muted), { textAlign: "center", lineHeight: 22 }]}>{message}</Text> : null}
      {actionLabel ? <CandyButton title={actionLabel} onPress={onAction} style={{ alignSelf: "stretch", marginTop: 8 }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  promo: {
    borderRadius: 26, paddingVertical: 14, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12,
    boxShadow: "inset 0px 3px 0px rgba(255,255,255,0.6), 0px 7px 0px #D49400, 0px 14px 26px rgba(212,148,0,0.3)",
  },
  premiumTag: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 10, boxShadow: "inset 0px 2px 0px rgba(255,255,255,0.5), 0px 2px 0px #D49400" },
  card: {
    backgroundColor: "rgba(255,255,255,0.94)",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    borderRadius: 28,
    padding: 16,
    boxShadow: shadows.card,
  },
  purpleCard: {
    borderRadius: 28,
    padding: 16,
    boxShadow: "inset 0px 3px 0px rgba(255,255,255,0.35), 0px 7px 0px #4528C9, 0px 14px 26px rgba(74,47,208,0.35)",
    marginBottom: 7,
  },
  candy: { borderRadius: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 22, flexDirection: "row", gap: 8, overflow: "hidden" },
  candyShine: { position: "absolute", top: 3, left: 14, right: 14, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.5)" },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingLeft: 8, paddingRight: 12, borderRadius: 19, boxShadow: shadows.chip },
  pill: { paddingVertical: 5, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.pill, overflow: "hidden" },
  toggle: { width: 50, height: 30, borderRadius: 15 },
  knob: { position: "absolute", top: 3, width: 24, height: 24, borderRadius: 12, backgroundColor: "#FFFFFF", boxShadow: "0px 2px 4px rgba(0,0,0,0.2)" },
  segTrack: { flexDirection: "row", padding: 4, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.8)" },
  segItem: { height: 32, paddingHorizontal: 14, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  filter: { height: 38, paddingHorizontal: 12, borderRadius: 19, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  circleBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF",
    alignItems: "center", justifyContent: "center", boxShadow: shadows.chip,
  },
  input: {
    height: 50, borderRadius: 16, borderWidth: 2, borderColor: colors.inputBorder, paddingHorizontal: 14,
    fontFamily: fonts.medium, fontSize: 16, color: colors.ink, backgroundColor: colors.inputBg,
  },
  modalBg: { flex: 1, backgroundColor: "rgba(42,35,80,0.45)", justifyContent: "center", padding: 24 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 12 },
});
