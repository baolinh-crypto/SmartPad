import { useState } from "react";
import {
  View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet,
  KeyboardAvoidingView, ScrollView, Platform, Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../firebase";
import { authErrorMessage } from "../authErrors";
import { colors, fonts, text } from "../theme";

export default function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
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
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* Phần đầu màn có nền tối nên dùng chữ sáng trên thanh trạng thái */}
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Đầu trang tối: biểu tượng + tên app */}
        <View style={[styles.header, { paddingTop: insets.top + 56 }]}>
          <Logo />
          <View style={{ gap: 6 }}>
            <Text style={text(30, "bold", colors.cream)}>
              Smart<Text style={{ color: colors.rustSoft }}>Pad</Text>
            </Text>
            <Text style={[text(15, "regular", colors.inkText), { lineHeight: 22 }]}>
              Theo dõi tư thế ngồi học của con, ngay trên điện thoại của bạn.
            </Text>
          </View>
        </View>

        <View style={styles.form}>
          <Text style={text(22, "bold")}>Đăng nhập</Text>

          <View style={styles.field}>
            <Text style={text(13, "semibold")}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="vd. me.linh@gmail.com"
              placeholderTextColor={colors.faint}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.field}>
            <Text style={text(13, "semibold")}>Mật khẩu</Text>
            <TextInput
              style={styles.input}
              placeholder="Ít nhất 6 ký tự"
              placeholderTextColor={colors.faint}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <View style={styles.rowBetween}>
            <Pressable style={styles.remember} onPress={() => setRemember(!remember)} accessibilityRole="checkbox" accessibilityState={{ checked: remember }}>
              <View style={[styles.checkbox, remember && styles.checkboxOn]}>
                {remember && <Ionicons name="checkmark" size={14} color={colors.card} />}
              </View>
              <Text style={text(13, "regular", colors.body)}>Ghi nhớ đăng nhập</Text>
            </Pressable>
            <Pressable onPress={handleForgot}>
              <Text style={text(13, "semibold", colors.rust)}>Quên mật khẩu?</Text>
            </Pressable>
          </View>

          {error ? <Text style={text(13, "regular", "#B42318")}>{error}</Text> : null}

          <Pressable style={styles.button} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color={colors.onRust} /> : <Text style={text(16, "semibold", colors.onRust)}>Đăng nhập</Text>}
          </Pressable>

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={text(12, "regular", colors.faint)}>hoặc</Text>
            <View style={styles.orLine} />
          </View>

          <Pressable style={styles.otpButton} onPress={() => Alert.alert("Sắp có", "Đăng nhập bằng mã OTP sẽ được thêm sau.")}>
            <Text style={text(15, "semibold")}>Đăng nhập bằng mã OTP qua SĐT</Text>
          </Pressable>
        </View>

        <View style={{ flex: 1 }} />
        <View style={[styles.footer, { paddingBottom: insets.bottom + 32 }]}>
          <Text style={text(14, "regular", colors.body)}>
            Chưa có tài khoản?{" "}
            <Text style={{ fontFamily: fonts.bold, color: colors.rust }} onPress={() => navigation.navigate("Register")}>
              Đăng ký
            </Text>
          </Text>
          <Text style={[text(11, "regular", colors.faint), { textAlign: "center", lineHeight: 16 }]}>
            Tiếp tục nghĩa là bạn đồng ý với Điều khoản và Chính sách bảo vệ dữ liệu của trẻ.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Biểu tượng SmartPad: ô vuông rust với 4 chấm cảm biến + 1 chấm giữa (vẽ lại từ SVG 64×64)
function Logo() {
  const dot = (cx, cy, r, color) => (
    <View style={{ position: "absolute", left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color }} />
  );
  return (
    <View style={{ width: 64, height: 64 }}>
      <View style={{ position: "absolute", left: 4, top: 4, width: 56, height: 56, borderRadius: 18, backgroundColor: colors.rust }} />
      {dot(19, 19, 5, colors.onRust)}
      {dot(45, 19, 5, colors.onRust)}
      {dot(19, 45, 5, colors.onRust)}
      {dot(45, 45, 5, colors.onRust)}
      {dot(32, 32, 4, colors.ink)}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { flexGrow: 1 },
  header: {
    backgroundColor: colors.ink, borderBottomLeftRadius: 36, borderBottomRightRadius: 36,
    paddingHorizontal: 28, paddingBottom: 36, gap: 18,
  },
  form: { paddingTop: 28, paddingHorizontal: 24, gap: 16 },
  field: { gap: 6 },
  input: {
    ...text(15), padding: 14, borderWidth: 1, borderColor: colors.inputBorder,
    borderRadius: 14, backgroundColor: colors.card,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  remember: { flexDirection: "row", alignItems: "center", gap: 8 },
  checkbox: {
    width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: colors.inputBorder,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.card,
  },
  checkboxOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  button: { backgroundColor: colors.rust, padding: 15, borderRadius: 16, alignItems: "center" },
  orRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  otpButton: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.inputBorder,
    padding: 14, borderRadius: 16, alignItems: "center",
  },
  footer: { paddingHorizontal: 24, paddingTop: 24, alignItems: "center", gap: 10 },
});
