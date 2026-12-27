// Đăng nhập — design/v2/html/V2Login.html
import { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, ScrollView, Platform, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../firebase";
import { authErrorMessage } from "../authErrors";
import { colors, text, fonts } from "../theme";
import { Background, Card, CandyButton, Field, Art } from "../components/ui";

const DECOS = [
  ["deco-cloud", 10, 30, 96],
  ["deco-cloud", 270, 10, 110],
  ["deco-sparkle", 190, 26, 26],
  ["deco-heart", 34, 760, 44, -14],
  ["deco-flower", 318, 742, 52, 10],
  ["deco-bubble", 340, 520, 34],
  ["deco-bubble", 8, 470, 22],
  ["deco-leaf", 290, 790, 40, 40],
];

export default function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      // Không cần chuyển màn ở đây: App.js tự chuyển khi thấy đã đăng nhập
    } catch (e) {
      setError(authErrorMessage(e.code));
    } finally {
      setLoading(false);
    }
  }

  // Firebase gửi email có link đặt lại mật khẩu
  async function handleForgot() {
    if (!email.trim()) {
      setError("Nhập email trước, rồi bấm Quên mật khẩu.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert("Đã gửi email", `Kiểm tra hộp thư ${email.trim()} để đặt lại mật khẩu.`);
    } catch (e) {
      setError(authErrorMessage(e.code));
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Background decos={DECOS} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Ba nhân vật: Khủng Long Đậu, Gấu Mật, Thỏ Mây */}
          <View style={styles.mascots}>
            <View style={styles.glow} />
            <Art name="mascot-khung-long-dau" size={108} rotate={-8} style={{ position: "absolute", left: "2%", top: 118 }} />
            <Art name="mascot-gau-mat" size={140} style={{ position: "absolute", alignSelf: "center", top: 70 }} />
            <Art name="mascot-tho-may" size={108} rotate={8} style={{ position: "absolute", right: "2%", top: 116 }} />
            <Art name="deco-star" size={48} rotate={14} style={{ position: "absolute", right: "8%", top: 110 }} />
          </View>

          <View style={styles.brand}>
            <Text style={styles.logo}>SmartPad</Text>
            <Text style={text(16, "bold", colors.muted)}>Ngồi đúng · nhận sao · mở skin mới!</Text>
          </View>

          <Card style={{ padding: 18, gap: 12 }}>
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="vd. me.linh@gmail.com" />
            <Field label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry placeholder="Ít nhất 6 ký tự" />
            {error ? <Text style={text(13, "semibold", colors.coral)}>{error}</Text> : null}
            <CandyButton title="Bắt đầu thôi!" onPress={handleLogin} loading={loading} style={{ marginTop: 6 }} />
            <Text style={[styles.link, { alignSelf: "center" }]} onPress={handleForgot}>Quên mật khẩu?</Text>
          </Card>

          <Text style={[text(15, "semibold"), { textAlign: "center" }]}>
            Chưa có tài khoản?{" "}
            <Text style={[styles.link, { fontFamily: fonts.bold, fontSize: 15 }]} onPress={() => navigation.navigate("Register")}>Đăng ký</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 18, gap: 14 },
  mascots: { height: 262 },
  glow: {
    position: "absolute", left: 30, right: 30, top: 160, height: 80, borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.7)", boxShadow: "0px 0px 30px 20px rgba(255,255,255,0.6)",
  },
  brand: { alignItems: "center", gap: 4, marginTop: -6 },
  logo: {
    fontFamily: fonts.display, fontSize: 50, lineHeight: 60, color: "#5937EC",
    textShadowColor: "#FFFFFF", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0,
  },
  link: { ...text(14, "semibold", colors.purpleDark), textDecorationLine: "underline" },
});
