import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import Svg, { Rect, Circle } from "react-native-svg";
import { doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase";
import { colors, text } from "../theme";
import { Screen, BackHeader, PrimaryButton, CheckDot } from "../components/ui";
import { useFamily, isPadOnline } from "../data/FamilyContext";
import { claimPad, updatePad } from "../data/actions";

// Bước 3/4 khi thiết lập (design/html/Pair.html):
//  1) Nhập mã đệm → gắn đệm với hồ sơ con (thiết kế là quét QR; tạm thay bằng ô nhập mã)
//  2) Con ngồi thẳng 5 giây → lưu "mốc tư thế" = lực trung bình 4 góc vào pads/{id}.baseline
const HOLD_SEC = 5;
const CORNERS = [
  { key: "fl", label: "Trước trái", cx: 42, cy: 42 },
  { key: "fr", label: "Trước phải", cx: 148, cy: 42 },
  { key: "bl", label: "Sau trái", cx: 42, cy: 148 },
  { key: "br", label: "Sau phải", cx: 148, cy: 148 },
];

export default function PairScreen({ navigation, route }) {
  const { uid, kids, child: activeChild, now } = useFamily();
  const child = kids.find((k) => k.id === route.params?.childId) ?? activeChild;
  const padId = child?.padId ?? null;

  const [code, setCode] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");
  const [padState, setPadState] = useState({ padId: null, data: null });
  const [seconds, setSeconds] = useState(HOLD_SEC);
  const [calibrated, setCalibrated] = useState(false);
  const samples = useRef([]);
  const latest = useRef(null);

  // Theo dõi đệm vừa ghép (realtime) để đọc lực 4 góc
  useEffect(() => {
    if (!padId) return;
    return onSnapshot(doc(db, "pads", padId), (s) => setPadState({ padId, data: s.exists() ? { id: s.id, ...s.data() } : null }));
  }, [padId]);

  const pad = padId && padState.padId === padId ? padState.data : null;
  const online = isPadOnline(pad, now);
  const pressure = online ? pad?.current?.pressure : null;
  const sitting = Boolean(pressure && pad.current.posture !== "empty");

  // Ghi nhớ số đo mới nhất để đồng hồ đếm ngược lấy mẫu
  useEffect(() => {
    latest.current = pressure;
  }, [pressure]);

  // Đếm ngược khi con đang ngồi; mỗi giây lấy một mẫu lực. Con đứng dậy thì tạm dừng.
  useEffect(() => {
    if (calibrated || !sitting || !padId) return;
    if (seconds === 0) {
      const n = samples.current.length || 1;
      const avg = (k) => Math.round(samples.current.reduce((sum, p) => sum + p[k], 0) / n);
      updatePad(padId, {
        baseline: { fl: avg("fl"), fr: avg("fr"), bl: avg("bl"), br: avg("br"), at: serverTimestamp() },
        calibratedAt: serverTimestamp(),
      })
        .then(() => setCalibrated(true))
        .catch((e) => setError("Không lưu được mốc: " + e.code));
      return;
    }
    const t = setTimeout(() => {
      if (latest.current) samples.current.push(latest.current);
      setSeconds((s) => s - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [seconds, sitting, calibrated, padId]);

  async function connect() {
    const id = code.trim().toUpperCase();
    if (!/^SP-\d{4}$/.test(id)) return setError("Mã đệm có dạng SP-0001 (in dưới mặt đệm).");
    setError("");
    setClaiming(true);
    try {
      await claimPad(uid, child.id, child.name, id);
    } catch (e) {
      setError(e.message.startsWith("Đệm") ? e.message : "Không ghép được: " + (e.code || e.message));
    } finally {
      setClaiming(false);
    }
  }

  // Lực mỗi góc tính theo % tổng lực
  const total = pressure ? pressure.fl + pressure.fr + pressure.bl + pressure.br : 0;
  const share = (k) => (total ? pressure[k] / total : 0.25);

  let statusText = "Ghép đôi đệm để bắt đầu";
  if (padId && !online) statusText = "Bật đệm (hoặc chạy bộ giả lập) để lấy mốc";
  else if (padId && calibrated) statusText = "Đã ghi mốc tư thế ✓";
  else if (padId && !sitting) statusText = "Cho con ngồi lên đệm để bắt đầu";
  else if (padId) statusText = `Đang ghi mốc… ${seconds} giây`;

  if (!child) {
    return (
      <Screen>
        <BackHeader caption="Bước 3 / 4" onBack={() => navigation.goBack()} />
        <Text style={text(16)}>Chưa có hồ sơ con. Hãy tạo hồ sơ trước.</Text>
        <PrimaryButton title="Tạo hồ sơ con" onPress={() => navigation.replace("Profile", { mode: "new" })} />
      </Screen>
    );
  }

  return (
    <Screen gap={18} style={{ paddingBottom: 28 }}>
      <BackHeader caption="Bước 3 / 4" onBack={() => navigation.goBack()} />

      {/* Thanh tiến trình 4 đoạn */}
      <View style={styles.steps}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.step, { backgroundColor: i < 3 ? colors.rust : colors.border }]} />
        ))}
      </View>

      <View style={{ gap: 6 }}>
        <Text style={[text(24, "bold"), { lineHeight: 30 }]}>Lấy mốc tư thế cho {child.name}</Text>
        <Text style={[text(14, "regular", colors.body), { lineHeight: 20 }]}>
          Cho con ngồi thẳng, thoải mái, hai chân chạm sàn. Giữ yên 5 giây để đệm ghi lại cách con ngồi cân bằng.
        </Text>
      </View>

      {/* Thẻ tối: sơ đồ đệm + lực 4 góc (chấm to = góc đó nhận nhiều lực) */}
      <View style={styles.padCard}>
        <Svg width={190} height={190} viewBox="0 0 190 190" accessibilityLabel="Lực trên bốn góc đệm">
          <Rect x={10} y={10} width={170} height={170} rx={44} fill={colors.inkSoft} />
          <Rect x={34} y={34} width={122} height={122} rx={30} fill="none" stroke={colors.sage} strokeWidth={1.5} strokeDasharray="4 6" />
          {CORNERS.map((c) => (
            <Circle key={c.key} cx={c.cx} cy={c.cy} r={pressure ? Math.max(6, Math.min(20, share(c.key) * 56)) : 14} fill={pressure ? colors.aqua : colors.sage} />
          ))}
          <Circle cx={95} cy={95} r={10} fill={colors.cream} />
          <Circle cx={95} cy={95} r={22} fill="none" stroke={colors.cream} strokeWidth={2} opacity={0.5} />
        </Svg>

        <View style={styles.sensorRow}>
          {CORNERS.map((c) => (
            <View key={c.key} style={styles.sensor}>
              <Text style={text(11, "regular", colors.sage)}>{c.label}</Text>
              <Text style={text(15, "bold", colors.cream)}>{pressure ? `${Math.round(share(c.key) * 100)}%` : "—"}</Text>
            </View>
          ))}
        </View>

        <Text style={[text(14, "semibold", colors.aqua), { textAlign: "center" }]}>{statusText}</Text>
      </View>

      {/* Các bước */}
      <View style={styles.doneCard}>
        {padId ? (
          <StepRow done label={`Đã ghép đệm · ${padId}`} />
        ) : (
          <View style={{ gap: 8 }}>
            <Text style={text(13, "semibold")}>Mã đệm (in dưới mặt đệm)</Text>
            <View style={styles.codeRow}>
              <TextInput
                style={styles.input}
                value={code}
                onChangeText={setCode}
                placeholder="SP-0001"
                placeholderTextColor={colors.faint}
                autoCapitalize="characters"
              />
              <Pressable style={styles.connectBtn} onPress={connect} disabled={claiming}>
                {claiming ? <ActivityIndicator color={colors.onRust} /> : <Text style={text(14, "semibold", colors.onRust)}>Kết nối</Text>}
              </Pressable>
            </View>
          </View>
        )}
        <StepRow done={online} label={online ? "Đệm đã kết nối mạng" : "Chờ đệm kết nối mạng"} />
        <StepRow done label={`Hồ sơ con: ${child.name}${child.age ? `, ${child.age} tuổi` : ""}`} />
        {error ? <Text style={text(13, "regular", "#B42318")}>{error}</Text> : null}
      </View>

      <View style={{ flex: 1 }} />
      {/* Hoàn tất: quay về màn chính (bỏ các bước thiết lập khỏi lịch sử) */}
      <PrimaryButton title={calibrated || !padId ? "Hoàn tất" : "Bỏ qua, lấy mốc sau"} onPress={() => navigation.popToTop()} />
    </Screen>
  );
}

function StepRow({ done, label }) {
  return (
    <View style={styles.doneRow}>
      {done ? <CheckDot /> : <View style={styles.pending} />}
      <Text style={text(13, "regular", done ? colors.ink : colors.muted)}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: "row", gap: 6 },
  step: { flex: 1, height: 5, borderRadius: 3 },
  padCard: {
    backgroundColor: colors.ink, borderRadius: 28, paddingVertical: 28, paddingHorizontal: 20,
    alignItems: "center", gap: 18,
  },
  sensorRow: { flexDirection: "row", gap: 8, alignSelf: "stretch" },
  sensor: { flex: 1, alignItems: "center" },
  doneCard: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 18,
    paddingVertical: 14, paddingHorizontal: 16, gap: 8,
  },
  doneRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  pending: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.inputBorder },
  codeRow: { flexDirection: "row", gap: 8 },
  input: {
    ...text(15), flex: 1, padding: 12, borderWidth: 1, borderColor: colors.inputBorder,
    borderRadius: 12, backgroundColor: colors.card,
  },
  connectBtn: { backgroundColor: colors.rust, borderRadius: 12, paddingHorizontal: 16, justifyContent: "center" },
});
