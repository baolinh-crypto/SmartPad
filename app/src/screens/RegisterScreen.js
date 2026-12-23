// Màn này không có trong thiết kế: làm theo cùng phong cách với màn Đăng nhập
import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase";
import { authErrorMessage } from "../authErrors";
import { colors, text } from "../theme";
import { BackHeader } from "../components/ui";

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
    // KeyboardAvoidingView + ScrollView: khi bàn phím hiện, nội dung đẩy lên/cuộn được
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
      >
        <StatusBar style="dark" />
        <BackHeader caption="Tạo tài khoản" onBack={() => navigation.goBack()} />

        <View style={{ gap: 6 }}>
          <Text style={[text(24, "bold"), { lineHeight: 30 }]}>Tạo tài khoản phụ huynh</Text>
          <Text style={[text(14, "regular", colors.body), { lineHeight: 20 }]}>
            Một tài khoản dùng cho cả gia đình. Bạn sẽ thêm hồ sơ con và ghép đôi đệm sau.
          </Text>
        </View>

        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="vd. me.linh@gmail.com" />
        <Field label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry placeholder="Ít nhất 6 ký tự" />
        <Field label="Nhập lại mật khẩu" value={confirm} onChangeText={setConfirm} secureTextEntry />

        {error ? <Text style={text(13, "regular", "#B42318")}>{error}</Text> : null}

        <Pressable style={styles.button} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.onRust} /> : <Text style={text(16, "semibold", colors.onRust)}>Đăng ký</Text>}
        </Pressable>

        <Text style={[text(11, "regular", colors.faint), { textAlign: "center", lineHeight: 16 }]}>
          Tiếp tục nghĩa là bạn đồng ý với Điều khoản và Chính sách bảo vệ dữ liệu của trẻ.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, ...inputProps }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={text(13, "semibold")}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor={colors.faint} {...inputProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.cream },
  content: { flexGrow: 1, paddingHorizontal: 24, gap: 16 },
  input: {
    ...text(15), padding: 14, borderWidth: 1, borderColor: colors.inputBorder,
    borderRadius: 14, backgroundColor: colors.card,
  },
  button: { backgroundColor: colors.rust, padding: 15, borderRadius: 16, alignItems: "center", marginTop: 4 },
});
