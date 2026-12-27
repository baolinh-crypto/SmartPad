// Giao diện Premium — design/v2/html/V2Premium*.html
// Luồng: Intro → Kids → Analyzing → PremiumHome. Mở bằng nút vương miện (Trang chủ), thẻ vàng ở Thống kê / Cài đặt.
// BẢN TRÌNH DIỄN (README design v2, chốt 26/12): chưa thu phí, chưa có AI thật.
// "Phân tích" là câu viết sẵn theo quy tắc từ số liệu thật của bé đang chọn (src/data/insight.js);
// bé chỉ nhập ở màn Kids (chưa có hồ sơ thật) thì hiện số liệu mẫu.
import { useEffect, useMemo, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient as SvgGradient, Stop, Circle } from "react-native-svg";
import { colors, text, display } from "../theme";
import { Screen, Card, GradientTitle, CandyButton, Art, Avatar, Field, ProgressBar, PREMIUM_BG, useSvgId } from "../components/ui";
import ScheduleCard from "../components/ScheduleCard";
import { useFamily } from "../data/FamilyContext";
import { childSettings } from "../data/defaults";
import { updateProfile } from "../data/actions";
import { parseTime } from "../data/stats";
import { weekInsight, scoreLabel, TIPS } from "../data/insight";

const MASCOTS = ["mascot-gau-mat", "mascot-khung-long-dau", "mascot-meo-sao-bang", "mascot-tho-may", "mascot-robo-bip"];
const MAX_KIDS = 5;

const groupOf = (age) => (Number(age) >= 12 ? "Nhóm 12–17 tuổi · tự quản" : "Nhóm 5–11 tuổi · bố mẹ đồng hành");
const clock = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// Dòng "‹ Quay lại" + chữ nhỏ bên phải (Bước 1 / 2)
function TopBar({ onBack, step }) {
  return (
    <View style={styles.topBar}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel="Quay lại" hitSlop={8}>
          <Ionicons name="chevron-back" size={20} color={colors.ink} />
          <Text style={text(15, "bold")}>Quay lại</Text>
        </Pressable>
      ) : <View />}
      {step ? <Text style={text(13, "bold", "#8A5A00")}>{step}</Text> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 1. Giới thiệu Premium
// ---------------------------------------------------------------------------
const FEATURES = [
  { colors: ["#F2ECFF", "#D9CCFF"], title: "Phân tích sức khỏe bằng AI", sub: "Báo cáo tuần, tháng từ thói quen ngồi của bé", icon: "robo" },
  { colors: ["#E8F7FF", "#C2E8FF"], title: "Thời khóa biểu", sub: "Lịch học, giờ nghỉ, báo khi bé chưa vào chỗ hoặc ngồi quá lâu", icon: "calendar" },
  { colors: ["#E9FBEF", "#C4F0D2"], title: "Quản lý nhiều bé", sub: "Mỗi bé một hồ sơ, lịch và báo cáo riêng", icon: "kids" },
];

export function PremiumIntroScreen({ navigation }) {
  return (
    <Screen bg={PREMIUM_BG} tabBar={false} decos={[["deco-cloud", 280, -20, 100], ["deco-star", 24, 96, 34, -14], ["deco-flower", 340, 640, 40, 10]]}>
      <TopBar onBack={() => navigation.goBack()} />
      <View style={{ alignItems: "center", gap: 4 }}>
        <View style={styles.crownWrap}>
          <View style={styles.crownGlow} />
          <Art name="deco-crown" size={104} />
          <Art name="deco-sparkle" size={24} style={{ position: "absolute", left: 6, top: 10 }} />
          <Art name="deco-sparkle" size={18} style={{ position: "absolute", right: 10, top: 0 }} />
        </View>
        <GradientTitle size={33} premium center>SmartPad Premium</GradientTitle>
        <Text style={text(15, "bold", colors.muted)}>Trợ lý AI chăm dáng ngồi cho cả nhà</Text>
      </View>

      {FEATURES.map((f) => (
        <LinearGradient key={f.title} colors={f.colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.feature}>
          <View style={styles.featureIcon}>
            {f.icon === "robo" && <Art name="mascot-robo-bip" size={44} />}
            {f.icon === "calendar" && <Ionicons name="calendar-outline" size={30} color="#1689C4" />}
            {f.icon === "kids" && (
              <View style={{ width: 44, height: 40 }}>
                <Art name="mascot-gau-mat" size={30} style={{ position: "absolute", left: 0, top: 0 }} />
                <Art name="mascot-khung-long-dau" size={30} style={{ position: "absolute", right: 0, bottom: 0 }} />
              </View>
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={display(18)}>{f.title}</Text>
            <Text style={[text(13, "semibold", colors.muted), { lineHeight: 18 }]}>{f.sub}</Text>
          </View>
        </LinearGradient>
      ))}

      <Card colors={["#FFFFFF", "#FFF5D6"]} style={styles.price}>
        <View>
          {/* Giá chưa chốt – giữ chỗ giống thiết kế */}
          <Text style={display(24, "#5937EC")}>[GIÁ] / tháng</Text>
          <Text style={text(12, "bold", colors.muted)}>Hủy bất cứ lúc nào</Text>
        </View>
        <LinearGradient colors={["#FFA3C2", "#FF5C8A"]} style={styles.trial}>
          <Text style={text(13, "bold", "#FFFFFF")}>Dùng thử 7 ngày</Text>
        </LinearGradient>
      </Card>

      <CandyButton
        title="Nâng cấp ngay"
        variant="yellow"
        height={56}
        fontSize={19}
        icon={<Art name="deco-crown" size={26} />}
        onPress={() => navigation.navigate("PremiumKids")}
      />
      <Text style={[text(12, "semibold", colors.muted), { textAlign: "center", marginTop: -4 }]}>Bản trình diễn · chưa thu phí</Text>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// 2. Nhập số bé, tên, tuổi
// ---------------------------------------------------------------------------
export function PremiumKidsScreen({ navigation }) {
  const { kids } = useFamily();
  // Điền sẵn từ hồ sơ thật; chưa có thì 1 dòng trống
  const [list, setList] = useState(() =>
    kids?.length ? kids.slice(0, MAX_KIDS).map((k) => ({ id: k.id, name: k.name ?? "", age: k.age ? String(k.age) : "" })) : [{ name: "", age: "" }]
  );

  const setCount = (n) => {
    const count = Math.max(1, Math.min(MAX_KIDS, n));
    setList((cur) => (count > cur.length ? [...cur, ...Array.from({ length: count - cur.length }, () => ({ name: "", age: "" }))] : cur.slice(0, count)));
  };
  const edit = (i, key, value) => setList((cur) => cur.map((k, j) => (j === i ? { ...k, [key]: value } : k)));

  function start() {
    const bad = list.findIndex((k) => !k.name.trim() || !(Number(k.age) >= 3 && Number(k.age) <= 18));
    if (bad >= 0) return Alert.alert("Thiếu thông tin", `Nhập tên và tuổi (3–18) cho bé thứ ${bad + 1}.`);
    navigation.navigate("PremiumAnalyzing", { kids: list.map((k) => ({ ...k, name: k.name.trim(), age: Number(k.age) })) });
  }

  return (
    <Screen bg={PREMIUM_BG} tabBar={false} decos={[["deco-cloud", 290, -18, 96], ["deco-sparkle", 24, 180, 20]]}>
      <TopBar onBack={() => navigation.goBack()} step="Bước 1 / 2" />
      <GradientTitle size={30} premium>Bạn quản lý mấy bé?</GradientTitle>

      <Card style={styles.stepper}>
        <StepButton icon="remove" onPress={() => setCount(list.length - 1)} disabled={list.length <= 1} label="Bớt một bé" />
        <View style={{ alignItems: "center" }}>
          <Text style={[display(46, "#5937EC"), { lineHeight: 50 }]}>{list.length}</Text>
          <Text style={text(13, "bold", colors.muted)}>bé</Text>
        </View>
        <StepButton icon="add" onPress={() => setCount(list.length + 1)} disabled={list.length >= MAX_KIDS} label="Thêm một bé" />
      </Card>

      {list.map((k, i) => (
        <Card key={i} style={styles.kidCard}>
          <Avatar size={64} mascot={MASCOTS[i % MASCOTS.length]} />
          <View style={{ flex: 1, gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Field label="Tên bé" value={k.name} onChangeText={(v) => edit(i, "name", v)} placeholder="vd. An" style={{ flex: 1 }} maxLength={30} />
              <Field label="Tuổi" value={k.age} onChangeText={(v) => edit(i, "age", v.replace(/\D/g, ""))} keyboardType="number-pad" placeholder="8" style={{ width: 74 }} maxLength={2} />
            </View>
            {k.age ? (
              <Text style={[styles.groupTag, text(12, "bold", "#8A5A00")]}>{groupOf(k.age)}</Text>
            ) : null}
          </View>
        </Card>
      ))}

      <View style={styles.privacy}>
        <Art name="deco-leaf" size={26} />
        <Text style={[text(12, "semibold", colors.muted), { flex: 1, lineHeight: 17 }]}>
          SmartPad chỉ dùng dữ liệu ngồi của bé để phân tích, không chia sẻ cho bên thứ ba.
        </Text>
      </View>

      <View style={{ flex: 1 }} />
      <CandyButton title="Bắt đầu phân tích" onPress={start} height={54} />
    </Screen>
  );
}

function StepButton({ icon, onPress, disabled, label }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [pressed && { transform: [{ translateY: 3 }] }]}>
      <LinearGradient colors={["#FFFFFF", "#F1ECFF"]} style={[styles.stepBtn, disabled && { opacity: 0.45 }]}>
        <Ionicons name={icon} size={28} color="#5937EC" />
      </LinearGradient>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// 3. "AI đang phân tích" (hiệu ứng chờ ~4 giây rồi sang tổng quan)
// ---------------------------------------------------------------------------
const STEPS = ["Đọc dữ liệu 4 cảm biến lực", "Nhận ra thói quen ngồi lệch", "Đánh giá ảnh hưởng tới cột sống", "Viết gợi ý cho bố mẹ"];
const STEP_MS = 1000;

export function PremiumAnalyzingScreen({ navigation, route }) {
  const kids = route.params?.kids;
  const [done, setDone] = useState(0); // số bước đã xong

  useEffect(() => {
    if (done >= STEPS.length) {
      const t = setTimeout(() => navigation.replace("PremiumHome", { kids: kids ?? [] }), 500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setDone((d) => d + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [done, kids, navigation]);

  const first = kids?.[0]?.name ?? "bé";
  return (
    <Screen bg={PREMIUM_BG} tabBar={false} scroll={false} decos={[["deco-cloud", 10, 40, 80], ["deco-flower", 340, 760, 40], ["deco-bubble", 20, 760, 24]]}>
      <TopBar step="Bước 2 / 2" />
      <View style={{ alignItems: "center", marginTop: 4 }}>
        <View style={styles.orbit}>
          <View style={styles.orbitGlow} />
          <Art name="mascot-robo-bip" size={130} />
          <Art name="deco-sparkle" size={26} style={{ position: "absolute", left: 6, top: 30 }} />
          <Art name="deco-star" size={30} style={{ position: "absolute", right: 4, top: 22 }} />
          <Art name="deco-heart" size={26} style={{ position: "absolute", right: 14, bottom: 26 }} />
        </View>
      </View>
      <View style={{ gap: 0, alignItems: "center" }}>
        <GradientTitle size={24} premium center>AI đang phân tích thói quen</GradientTitle>
        <GradientTitle size={24} premium center>{`ngồi của ${first}`}</GradientTitle>
        <Text style={text(14, "semibold", colors.muted)}>Dựa trên 14 ngày dữ liệu từ đệm</Text>
      </View>
      <ProgressBar percent={(done / STEPS.length) * 100} height={16} tone="purple" track="rgba(255,255,255,0.7)" />
      <Card style={{ gap: 12, paddingVertical: 16 }}>
        {STEPS.map((s, i) => {
          const state = i < done ? "done" : i === done ? "doing" : "todo";
          return (
            <View key={s} style={styles.stepRow}>
              {state === "done" && (
                <LinearGradient colors={["#5DD88A", "#1E9A4C"]} style={styles.stepDot}>
                  <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                </LinearGradient>
              )}
              {state === "doing" && <ActivityIndicator color={colors.purple} style={styles.stepDot} />}
              {state === "todo" && <View style={[styles.stepDot, { backgroundColor: colors.pill }]} />}
              <Text style={text(15, "bold", state === "todo" ? colors.muted : colors.ink)}>{s}</Text>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// 4. Tổng quan Premium (có thanh tab riêng: Tổng quan, Báo cáo AI, Lịch học, Các bé)
// ---------------------------------------------------------------------------
const P_TABS = [
  { key: "home", label: "Tổng quan", icon: "home-outline" },
  { key: "report", label: "Báo cáo AI", icon: "sparkles-outline" },
  { key: "schedule", label: "Lịch học", icon: "calendar-outline" },
  { key: "kids", label: "Các bé", icon: "people-outline" },
];

// Số liệu mẫu cho bé chưa có hồ sơ thật
const SAMPLE = {
  score: 85, scoreDelta: 3, goodRatio: 0.82, goodDelta: 4, selfRate: 0.9, studySec: 7 * 3600,
  text: "Bé ngồi khá thẳng, thỉnh thoảng chồm người về trước khi viết bài.",
  tip: "Gợi ý: kéo ghế sát bàn hơn và nghỉ 5 phút sau mỗi 45 phút học.",
};

export function PremiumHomeScreen({ navigation, route }) {
  const { uid, kids: realKids, child, pad, events, now, online } = useFamily();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState("home");
  const [question, setQuestion] = useState("");

  // Danh sách bé: lấy từ màn Kids, nếu mở thẳng thì lấy hồ sơ thật
  const kids = useMemo(() => {
    const fromParams = route.params?.kids;
    if (fromParams?.length) return fromParams;
    return (realKids ?? []).map((k) => ({ id: k.id, name: k.name, age: k.age }));
  }, [route.params?.kids, realKids]);
  const initial = Math.max(0, kids.findIndex((k) => k.id && k.id === child?.id));
  const [selected, setSelected] = useState(initial);
  const kid = kids[selected] ?? kids[0];
  const isReal = !!kid?.id && kid.id === child?.id;

  const real = useMemo(() => (child ? weekInsight(child.name, events, pad, online, now) : null), [child, events, pad, online, now]);
  const data = isReal && real ? real : { ...SAMPLE, text: SAMPLE.text.replace("Bé", kid?.name ?? "Bé") };

  // Chọn bé: bé có hồ sơ thật thì đổi luôn hồ sơ đang xem để tải số liệu của bé đó
  function pick(i) {
    setSelected(i);
    const k = kids[i];
    if (k?.id && k.id !== child?.id) updateProfile(uid, { activeChildId: k.id }).catch(() => {});
  }

  const settings = childSettings(isReal ? child : null);
  const startMin = parseTime(settings.schedule.start);
  const other = kids.find((_, i) => i !== selected);
  const ask = () => {
    Alert.alert(
      "SmartPad trả lời (bản trình diễn)",
      (question.trim() ? `Bạn hỏi: "${question.trim()}"\n\n` : "") +
        "Trò chuyện với AI chưa có ở bản này. Một vài mẹo ngồi đúng:\n" +
        Object.values(TIPS).map((t) => "• " + t).join("\n")
    );
    setQuestion("");
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen bg={PREMIUM_BG} decos={[["deco-cloud", 290, 700, 100]]}>
        {/* Đầu trang: nhãn Premium + chọn bé */}
        <View style={styles.pHeader}>
          <Pressable onPress={() => navigation.navigate("Main")} accessibilityRole="button" accessibilityLabel="Về trang chủ">
            <LinearGradient colors={["#FFF3B8", "#FFC72C"]} style={styles.pBadge}>
              <Ionicons name="chevron-back" size={16} color={colors.ink} />
              <Art name="deco-crown" size={24} />
              <Text style={display(17)}>Premium</Text>
            </LinearGradient>
          </Pressable>
          <View style={{ flex: 1 }} />
          <View style={styles.kidChips}>
            {kids.slice(0, 3).map((k, i) => (
              <Pressable key={i} onPress={() => pick(i)} accessibilityRole="button" accessibilityState={{ selected: i === selected }} accessibilityLabel={`Xem bé ${k.name}`}>
                {i === selected ? (
                  <LinearGradient colors={["#A48FFF", "#6C4DFF", "#5937EC"]} locations={[0, 0.55, 1]} style={[styles.kidChip, styles.kidChipOn]}>
                    <Art name={MASCOTS[i % MASCOTS.length]} size={30} />
                    <Text style={text(14, "bold", "#FFFFFF")} numberOfLines={1}>{k.name}</Text>
                  </LinearGradient>
                ) : (
                  <View style={[styles.kidChip, styles.kidChipOff]}>
                    <Art name={MASCOTS[i % MASCOTS.length]} size={30} />
                    <Text style={text(14, "bold")} numberOfLines={1}>{k.name}</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </View>

        {tab === "home" && (
          <>
            <ScoreCard data={data} kidName={kid?.name ?? "bé"} />
            <View style={styles.tiles}>
              <Tile colors={["#FFF8DA", "#FFE58F"]} deco="deco-star" caption="Báo cáo tuần"
                value={data.goodRatio == null ? "Chưa có số liệu" : `Ngồi đúng ${Math.round(data.goodRatio * 100)}%`}
                note={data.goodDelta == null ? "Cần thêm dữ liệu" : `${data.goodDelta >= 0 ? "Tốt hơn" : "Kém hơn"} ${Math.abs(data.goodDelta)}%`}
                noteColor={data.goodDelta != null && data.goodDelta < 0 ? colors.coral : colors.greenText}
                onPress={() => setTab("report")} />
              <Tile colors={["#FFF0F6", "#FFC9DD"]} deco="deco-heart" caption="Báo cáo tháng" value={`Tháng ${new Date(now).getMonth() + 1}`} note="Xem chi tiết →" onPress={() => navigation.navigate("Main", { screen: "Stats" })} />
              <Tile colors={["#E3F8FF", "#B9E9FF"]} deco="deco-bubble" caption="Lịch học hôm nay"
                value={`${settings.schedule.start} – ${settings.schedule.end}`}
                note={`Nghỉ lúc ${clock(startMin + settings.reminder.breakAfterMin)}`}
                onPress={() => setTab("schedule")} />
              {other ? (
                <Tile colors={["#E8FBEF", "#BDEFCD"]} deco="deco-leaf" caption={`Bé ${other.name} · ${other.age} tuổi`} value={other.id === child?.id && real?.score != null ? `Điểm ${real.score}` : `Điểm ${SAMPLE.score}`} note="Đang làm tốt" onPress={() => pick(kids.indexOf(other))} />
              ) : (
                <Tile colors={["#E8FBEF", "#BDEFCD"]} deco="deco-leaf" caption="Quản lý nhiều bé" value="+ Thêm bé" note="Mỗi bé một báo cáo" onPress={() => setTab("kids")} />
              )}
            </View>
            <Card style={styles.ask}>
              <Art name="mascot-robo-bip" size={40} />
              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder={`Hỏi AI về dáng ngồi của ${kid?.name ?? "bé"}…`}
                placeholderTextColor="#8C86AD"
                style={[styles.askInput, text(15, "bold")]}
                returnKeyType="send"
                onSubmitEditing={ask}
                accessibilityLabel="Hỏi SmartPad"
              />
              <CandyButton title="Hỏi" height={44} fontSize={16} edge={4} onPress={ask} style={{ paddingHorizontal: 4 }} />
            </Card>
          </>
        )}

        {tab === "report" && <ReportTab data={data} kidName={kid?.name ?? "bé"} isReal={isReal} />}

        {tab === "schedule" && (
          isReal ? (
            <>
              <Text style={display(20)}>Thời khóa biểu</Text>
              <ScheduleCard uid={uid} child={child} />
              <Text style={[text(12, "semibold", colors.muted), { textAlign: "center" }]}>Thay đổi được lưu ngay và gửi xuống đệm.</Text>
            </>
          ) : (
            <Card style={{ gap: 8 }}>
              <Text style={display(18)}>Lịch học của {kid?.name ?? "bé"}</Text>
              <Text style={text(14, "medium", colors.muted)}>Bé này chưa có hồ sơ thật. Tạo hồ sơ ở tab “Các bé” để đặt lịch học riêng.</Text>
            </Card>
          )
        )}

        {tab === "kids" && (
          <>
            <Text style={display(20)}>Các bé</Text>
            {(realKids ?? []).map((k, i) => (
              <Pressable key={k.id} onPress={() => updateProfile(uid, { activeChildId: k.id })} accessibilityRole="button">
                <Card style={[styles.kidRow, k.id === child?.id && styles.kidRowOn]}>
                  <Avatar size={52} mascot={MASCOTS[i % MASCOTS.length]} />
                  <View style={{ flex: 1 }}>
                    <Text style={display(18)}>{k.age ? `${k.name} · ${k.age} tuổi` : k.name}</Text>
                    <Text style={text(12, "bold", "#8A5A00")}>{k.age ? groupOf(k.age) : "Chưa nhập tuổi"}</Text>
                  </View>
                  {k.id === child?.id
                    ? <Text style={text(12, "bold", colors.greenText)}>Đang xem</Text>
                    : <Ionicons name="chevron-forward" size={20} color={colors.muted} />}
                </Card>
              </Pressable>
            ))}
            <CandyButton title="+ Thêm hồ sơ bé" variant="yellow" onPress={() => navigation.navigate("Profile", { mode: "new" })} />
            <Text style={[text(12, "semibold", colors.muted), { textAlign: "center" }]}>Mỗi bé cần một đệm riêng để có số liệu.</Text>
          </>
        )}
      </Screen>

      {/* Thanh tab Premium: tab đang chọn là viên kẹo vàng */}
      <View style={[styles.pTabWrap, { bottom: insets.bottom + 12 }]}>
        <View style={styles.pTabBar}>
          {P_TABS.map((t) => {
            const on = t.key === tab;
            const content = (
              <>
                <Ionicons name={t.icon} size={22} color={on ? colors.ink : "#B76E00"} />
                <Text style={text(11, "bold", on ? colors.ink : colors.muted)} numberOfLines={1}>{t.label}</Text>
              </>
            );
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)} style={{ flex: 1 }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
                {on ? (
                  <LinearGradient colors={["#FFE68A", "#FFC72C", "#F5B000"]} locations={[0, 0.6, 1]} style={[styles.pTab, styles.pTabOn]}>{content}</LinearGradient>
                ) : (
                  <View style={styles.pTab}>{content}</View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

// Thẻ điểm sức khỏe tư thế + khung "AI phân tích"
function ScoreCard({ data }) {
  return (
    <Card style={{ gap: 10, paddingVertical: 14, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
        <ScoreRing score={data.score} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={text(12, "bold", colors.muted)}>ĐIỂM SỨC KHỎE TƯ THẾ</Text>
          <Text style={display(24)}>{scoreLabel(data.score)}</Text>
          {data.scoreDelta != null && (
            <Text style={text(13, "bold", data.scoreDelta >= 0 ? colors.greenText : colors.coral)}>
              {data.scoreDelta >= 0 ? "+" : ""}{data.scoreDelta} điểm so với tuần trước
            </Text>
          )}
        </View>
      </View>
      <LinearGradient colors={["#F4EFFF", "#E6DCFF"]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.aiBox}>
        <View style={styles.inline}>
          <Art name="deco-sparkle" size={16} />
          <Text style={text(12, "bold", "#5937EC")}>AI PHÂN TÍCH</Text>
        </View>
        <Text style={[text(14, "semibold"), { lineHeight: 20 }]}>{data.text}</Text>
        <Text style={[text(13, "bold"), { lineHeight: 19 }]}>{data.tip}</Text>
      </LinearGradient>
      <Text style={text(11, "semibold", colors.muted)}>Phân tích để tham khảo, không thay cho ý kiến bác sĩ.</Text>
    </Card>
  );
}

// Vòng điểm 88×88 màu vàng cam
function ScoreRing({ score }) {
  const size = 88;
  const stroke = 11;
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const p = score == null ? 0 : Math.max(0, Math.min(1, score / 100));
  const id = useSvgId("score");
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFD34D" />
            <Stop offset="1" stopColor="#F5A000" />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#F1ECFF" strokeWidth={stroke} fill="#FFFFFF" />
        {p > 0 && (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={`url(#${id})`} strokeWidth={stroke} fill="none"
            strokeDasharray={`${len * p} ${len}`} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        )}
      </Svg>
      <Text style={[display(26), { lineHeight: 28 }]}>{score ?? "—"}</Text>
      <Text style={text(11, "bold", colors.muted)}>/ 100</Text>
    </View>
  );
}

function Tile({ colors: grad, deco, caption, value, note, noteColor = colors.greenText, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ width: "48.5%" }} accessibilityRole="button" accessibilityLabel={`${caption}: ${value}`}>
      <LinearGradient colors={grad} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.tile}>
        <Art name={deco} size={34} rotate={10} style={{ position: "absolute", right: -2, top: -2 }} />
        <Text style={text(12, "bold", colors.muted)}>{caption}</Text>
        <Text style={display(19)} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        <Text style={text(12, "bold", noteColor)}>{note}</Text>
      </LinearGradient>
    </Pressable>
  );
}

// Tab "Báo cáo AI": tóm tắt tuần + gợi ý
function ReportTab({ data, kidName, isReal }) {
  const hours = Math.floor((data.studySec ?? 0) / 3600);
  const mins = Math.round(((data.studySec ?? 0) % 3600) / 60);
  const pctText = (x) => (x == null ? "—" : `${Math.round(x * 100)}%`);
  return (
    <>
      <Text style={display(20)}>Báo cáo AI tuần này</Text>
      <ScoreCard data={data} kidName={kidName} />
      <Card style={{ gap: 10 }}>
        <Text style={display(18)}>Số liệu tuần của {kidName}</Text>
        <ReportRow label="Thời gian ngồi học" value={`${hours} giờ ${mins}′`} />
        <ReportRow label="Tỉ lệ ngồi đúng" value={pctText(data.goodRatio)} />
        <ReportRow label="Con tự chỉnh sau rung nhắc" value={pctText(data.selfRate)} />
      </Card>
      <Card style={{ gap: 8 }}>
        <Text style={display(18)}>Mẹo ngồi đúng</Text>
        {Object.values(TIPS).map((t) => (
          <View key={t} style={[styles.inline, { alignItems: "flex-start" }]}>
            <Art name="deco-star" size={18} />
            <Text style={[text(14, "medium"), { flex: 1, lineHeight: 20 }]}>{t}</Text>
          </View>
        ))}
      </Card>
      {!isReal && <Text style={[text(12, "semibold", colors.muted), { textAlign: "center" }]}>Số liệu mẫu · bé chưa có hồ sơ và đệm thật.</Text>}
    </>
  );
}

function ReportRow({ label, value }) {
  return (
    <View style={[styles.inline, { justifyContent: "space-between" }]}>
      <Text style={text(14, "semibold", colors.muted)}>{label}</Text>
      <Text style={display(17)}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 28 },
  back: { flexDirection: "row", alignItems: "center", gap: 4 },
  crownWrap: { width: 150, height: 120, alignItems: "center", justifyContent: "center" },
  crownGlow: { position: "absolute", width: 150, height: 120, borderRadius: 75, backgroundColor: "rgba(255,236,150,0.75)", boxShadow: "0px 0px 30px 18px rgba(255,236,150,0.6)" },
  feature: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 22, borderWidth: 2, borderColor: "#FFFFFF",
    boxShadow: "inset 0px 3px 0px rgba(255,255,255,0.6), 0px 5px 0px rgba(150,90,20,0.12), 0px 10px 18px rgba(150,90,20,0.12)",
  },
  featureIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.85)", alignItems: "center", justifyContent: "center" },
  price: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16 },
  trial: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
  stepper: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, paddingHorizontal: 14 },
  stepBtn: { width: 52, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", boxShadow: "0px 4px 0px #CFC3F7" },
  kidCard: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  groupTag: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: "#FFF2C6", overflow: "hidden" },
  privacy: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.7)" },
  orbit: {
    width: 250, height: 250, borderRadius: 125, borderWidth: 2, borderStyle: "dashed", borderColor: "#C9B8FF",
    alignItems: "center", justifyContent: "center",
  },
  orbitGlow: { position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(255,255,255,0.7)", boxShadow: "0px 0px 30px 10px rgba(255,255,255,0.6)" },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  pHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  pBadge: {
    flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6, paddingLeft: 6, paddingRight: 12, borderRadius: 16,
    boxShadow: "inset 0px 2px 0px rgba(255,255,255,0.6), 0px 4px 0px #D49400",
  },
  kidChips: { flexDirection: "row", gap: 8, flexShrink: 1 },
  kidChip: { flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingLeft: 6, paddingRight: 12, borderRadius: 20, maxWidth: 120 },
  kidChipOn: { boxShadow: "inset 0px 2px 0px rgba(255,255,255,0.45), 0px 4px 0px #4528C9" },
  kidChipOff: { backgroundColor: "rgba(255,255,255,0.9)", boxShadow: "0px 3px 0px rgba(108,77,255,0.15)" },
  aiBox: { padding: 12, borderRadius: 16, gap: 5 },
  tiles: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 },
  tile: {
    overflow: "hidden", paddingVertical: 11, paddingHorizontal: 12, borderRadius: 20, borderWidth: 2, borderColor: "#FFFFFF", gap: 1,
    boxShadow: "inset 0px 3px 0px rgba(255,255,255,0.6), 0px 5px 0px rgba(108,77,255,0.12), 0px 9px 16px rgba(84,52,170,0.12)",
  },
  ask: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, paddingLeft: 12, paddingRight: 8 },
  askInput: { flex: 1, minWidth: 0, height: 44 },
  kidRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 14 },
  kidRowOn: { borderColor: "#C9B8FF" },
  pTabWrap: { position: "absolute", left: 12, right: 12 },
  pTabBar: {
    height: 70, padding: 7, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.96)", flexDirection: "row", gap: 4, alignItems: "center",
    boxShadow: "0px 8px 0px rgba(212,148,0,0.16), 0px 14px 28px rgba(150,90,20,0.2)",
  },
  pTab: { height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", gap: 2 },
  pTabOn: { boxShadow: "inset 0px 2px 0px rgba(255,255,255,0.55), 0px 4px 0px #D49400, 0px 8px 14px rgba(212,148,0,0.3)" },
});
