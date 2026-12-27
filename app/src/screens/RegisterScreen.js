// Đăng ký — không có trong thiết kế: làm cùng phong cách bản 2 với màn Đăng nhập
import { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase";
import { authErrorMessage } from "../authErrors";
import { colors, text } from "../theme";
import { Background, BackHeader, Card, CandyButton, Field, Art, GradientTitle } from "../components/ui";

const DECOS = [
  ["deco-cloud", 270, 10, 110],
  ["deco-sparkle", 40, 120, 26],
  ["deco-heart", 30, 760, 40, -14],
  ["deco-flower", 320, 740, 48, 10],
];

export default function RegisterScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!email || !password) return setError("Vui lòng nhập đủ thông tin.");
    if (password !== confirm) return setError("Mật khẩu nhập lại không khớp.");
    setError("");
    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
      // Đăng ký xong Firebase tự đăng nhập, App.js sẽ chuyển sang màn chính
    } catch (e) {
      setError(authErrorMessage(e.code));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Background decos={DECOS} />
      {/* KeyboardAvoidingView + ScrollView: khi bàn phím hiện, nội dung đẩy lên/cuộn được */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 28 }]}
          keyboardShouldPersistTaps="handled"
        >
          <BackHeader caption="Tạo tài khoản" onBack={() => navigation.goBack()} />

          <View style={styles.hero}>
            <Art name="mascot-robo-bip" size={96} />
            <View style={{ flex: 1 }}>
              <GradientTitle size={24}>Chào gia đình mới!</GradientTitle>
              <Text style={[text(14, "medium", colors.muted), { lineHeight: 20 }]}>
                Một tài khoản dùng cho cả nhà. Bạn sẽ thêm hồ sơ con và ghép đôi đệm sau.
              </Text>
            </View>
          </View>

          <Card style={{ padding: 18, gap: 12 }}>
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="vd. me.linh@gmail.com" />
            <Field label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry placeholder="Ít nhất 6 ký tự" />
            <Field label="Nhập lại mật khẩu" value={confirm} onChangeText={setConfirm} secureTextEntry />
            {error ? <Text style={text(13, "semibold", colors.coral)}>{error}</Text> : null}
            <CandyButton title="Tạo tài khoản" onPress={handleRegister} loading={loading} style={{ marginTop: 6 }} />
          </Card>

          <Text style={[text(12, "medium", colors.muted), { textAlign: "center", lineHeight: 17 }]}>
            Tiếp tục nghĩa là bạn đồng ý với Điều khoản và Chính sách bảo vệ dữ liệu của trẻ.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 18, gap: 16 },
  hero: { flexDirection: "row", alignItems: "center", gap: 10 },
});
