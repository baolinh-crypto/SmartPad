import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase";
import { authErrorMessage } from "../authErrors";
import { colors } from "../theme";

export default function RegisterScreen({ navigation }) {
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
    <View style={styles.screen}>
      <Pressable onPress={() => navigation.goBack()}>
        <Text style={styles.back}>‹ Quay lại</Text>
      </Pressable>
      <Text style={styles.title}>Tạo tài khoản phụ huynh</Text>

      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />

      <Text style={styles.label}>Mật khẩu</Text>
      <TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword} />

      <Text style={styles.label}>Nhập lại mật khẩu</Text>
      <TextInput style={styles.input} secureTextEntry value={confirm} onChangeText={setConfirm} />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? <ActivityIndicator color="#FFF8F3" /> : <Text style={styles.buttonText}>Đăng ký</Text>}
      </Pressable>

      <Text style={styles.note}>Tiếp tục nghĩa là bạn đồng ý với Điều khoản và Chính sách bảo vệ dữ liệu của trẻ.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream, padding: 24, paddingTop: 60, gap: 6 },
  back: { fontSize: 15, color: colors.muted, marginBottom: 12 },
  title: { fontSize: 24, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink, marginTop: 8 },
  input: { borderWidth: 1, borderColor: "#CFC6B8", borderRadius: 14, padding: 14, fontSize: 15, backgroundColor: colors.card, color: colors.ink },
  error: { color: "#B42318", fontSize: 13, marginTop: 6 },
  button: { backgroundColor: colors.rust, padding: 15, borderRadius: 16, alignItems: "center", marginTop: 16 },
  buttonText: { color: "#FFF8F3", fontSize: 16, fontWeight: "600" },
  note: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: 14, lineHeight: 18 },
});