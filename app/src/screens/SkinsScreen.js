// Bộ sưu tập vỏ đệm (màn mới ở bản 2) — design/v2/html/V2Skins.html
// Chọn một vỏ để xem; vỏ đã mở thì "Dùng mẫu này" (app đổi màu nền theo vỏ), chưa mở thì đổi bằng sao.
import { useMemo, useState } from "react";
import { View, Text, Image, Pressable, StyleSheet, Alert, Linking } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { colors, text, display, shadows } from "../theme";
import { Screen, GradientTitle, CandyButton, Art, BackHeader, useSvgId } from "../components/ui";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { rewardStats } from "../data/stats";
import { SKINS, skinById, childSkins, starBalance } from "../data/skins";
import { applySkin, buySkin } from "../data/actions";

const SHOP_URL = "https://smartpad-f4138.web.app/#skins"; // trang web trưng bày vỏ đệm
const DECOS = [
  ["deco-cloud", 280, -10, 96],
  ["deco-bubble", 4, 700, 22],
  ["deco-flower", 340, 690, 40, 10],
];

export default function SkinsScreen({ navigation }) {
  const { uid, child, pad, events, now, online } = useFamily();
  const settings = useMemo(() => childSettings(child), [child]);
  const r = useMemo(() => rewardStats(events, pad, online, settings, now), [events, pad, online, settings, now]);
  const { active, owned } = childSkins(child);
  const [selectedId, setSelectedId] = useState(active);
  const [busy, setBusy] = useState(false);
  const heroId = useSvgId("hero");

  const stars = starBalance(r.total, child);
  const selected = skinById(selectedId);
  const isOwned = owned.has(selected.id);
  const isActive = selected.id === active;

  async function run(action, done) {
    setBusy(true);
    try {
      await action();
      if (done) Alert.alert(done.title, done.message);
    } catch (e) {
      Alert.alert("Không lưu được", e.code ?? e.message);
    } finally {
      setBusy(false);
    }
  }

  function onMain() {
    if (!child) return;
    if (isOwned) return run(() => applySkin(uid, child.id, selected.id));
    if (stars < selected.price) {
      Alert.alert("Chưa đủ sao", `Cần thêm ${selected.price - stars} sao để mở vỏ ${selected.name}. Ngồi đúng tư thế để tích sao nhé!`);
      return;
    }
    Alert.alert("Mở vỏ đệm mới?", `Dùng ${selected.price} sao để mở vỏ ${selected.name}.`, [
      { text: "Để sau", style: "cancel" },
      { text: "Mở luôn", onPress: () => run(() => buySkin(uid, child.id, selected), { title: "Đã mở!", message: `Vỏ ${selected.name} đã vào bộ sưu tập.` }) },
    ]);
  }

  let mainTitle = "Dùng mẫu này";
  if (isActive) mainTitle = "Đang dùng";
  else if (!isOwned) mainTitle = `Mở · ${selected.price} sao`;

  return (
    <Screen decos={DECOS}>
      <BackHeader caption={`Kho sao: ${stars} sao`} onBack={() => navigation.goBack()} />
      <GradientTitle size={30}>Bộ sưu tập vỏ đệm</GradientTitle>

      {/* Vỏ đang chọn, hiện to */}
      <View style={styles.heroShadow}>
        <View style={styles.hero}>
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
            <Defs>
              <RadialGradient id={heroId} cx="50%" cy="80%" r="85%">
                <Stop offset="0" stopColor="#FFFFFF" />
                <Stop offset="0.45" stopColor="#DDE6FF" />
                <Stop offset="1" stopColor="#C8B8FF" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${heroId})`} />
          </Svg>
          <Art name="deco-sparkle" size={24} style={{ position: "absolute", left: 22, top: 20 }} />
          <Art name="deco-star" size={34} rotate={14} style={{ position: "absolute", right: 18, top: 16 }} />
          <Art name="deco-heart" size={26} rotate={-14} style={{ position: "absolute", left: 26, bottom: 58 }} />
          <Image source={selected.image} style={styles.heroImage} resizeMode="contain" accessibilityLabel={`Vỏ đệm ${selected.name}`} />
          <Text style={display(24)}>{selected.name}</Text>
          <Text style={[text(13, "medium", colors.muted), { textAlign: "center" }]}>Đổi vỏ đệm thì giao diện app đổi màu theo</Text>
        </View>
      </View>

      {/* Lưới 3 cột */}
      <View style={styles.grid}>
        {SKINS.map((s) => {
          const own = owned.has(s.id);
          const chosen = s.id === selected.id;
          return (
            <Pressable key={s.id} onPress={() => setSelectedId(s.id)} style={styles.cell} accessibilityState={{ selected: chosen }}>
              <View style={[styles.tileShadow, chosen && styles.tileChosen]}>
                <LinearGradient colors={s.tile} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.tile}>
                  <Image source={s.image} style={[styles.tileImage, !own && { opacity: 0.6 }]} resizeMode="contain" />
                  <Text style={[text(12, "bold"), styles.tileName]} numberOfLines={2}>{s.name}</Text>
                  {s.id === active ? (
                    <LinearGradient colors={["#5DD88A", "#1E9A4C"]} style={styles.badge}>
                      <Ionicons name="checkmark" size={11} color="#FFFFFF" />
                      <Text style={text(11, "bold", "#FFFFFF")}>Đang dùng</Text>
                    </LinearGradient>
                  ) : own ? (
                    <View style={[styles.badge, { backgroundColor: "#FFFFFF", boxShadow: "0px 2px 0px rgba(108,77,255,0.15)" }]}>
                      <Text style={text(12, "bold")}>Đã mở</Text>
                    </View>
                  ) : (
                    <View style={[styles.badge, { backgroundColor: "rgba(255,255,255,0.9)" }]}>
                      <Art name="deco-coin" size={14} />
                      <Text style={text(12, "bold")}>{s.price} sao</Text>
                    </View>
                  )}
                </LinearGradient>
              </View>
            </Pressable>
          );
        })}
        <View style={styles.cell}>
          <View style={styles.soon}>
            <Art name="deco-gift" size={40} style={{ opacity: 0.8 }} />
            <Text style={text(13, "bold", colors.muted)}>Sắp ra mắt</Text>
          </View>
        </View>
      </View>

      <View style={styles.buttons}>
        <CandyButton title={mainTitle} onPress={onMain} disabled={isActive} loading={busy} height={50} fontSize={17} style={{ flex: 1 }} />
        <CandyButton title="Mua vỏ đệm" variant="yellow" onPress={() => Linking.openURL(SHOP_URL)} height={50} fontSize={17} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroShadow: { borderRadius: 28, boxShadow: shadows.card },
  hero: {
    borderRadius: 28, borderWidth: 2, borderColor: "#FFFFFF", overflow: "hidden",
    paddingTop: 10, paddingHorizontal: 14, paddingBottom: 14, alignItems: "center", gap: 2,
  },
  heroImage: { width: 220, height: 170 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5, rowGap: 10 },
  cell: { width: "33.333%", paddingHorizontal: 5 },
  tileShadow: { flex: 1, borderRadius: 22, boxShadow: "0px 5px 0px rgba(108,77,255,0.14), 0px 10px 16px rgba(84,52,170,0.12)" },
  tileChosen: { boxShadow: "0px 0px 0px 3px #FFFFFF, 0px 0px 0px 6px #8E6BFF, 0px 10px 20px rgba(108,77,255,0.35)" },
  tile: { flex: 1, borderRadius: 22, borderWidth: 2, borderColor: "#FFFFFF", paddingVertical: 8, paddingHorizontal: 6, alignItems: "center", gap: 3 },
  tileImage: { width: "100%", height: 66 },
  tileName: { textAlign: "center", lineHeight: 14, minHeight: 28, textAlignVertical: "center" },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 12 },
  soon: {
    flex: 1, minHeight: 140, borderWidth: 3, borderStyle: "dashed", borderColor: "#B9A8F5", borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.55)", alignItems: "center", justifyContent: "center", gap: 4,
  },
  buttons: { flexDirection: "row", gap: 10 },
});
