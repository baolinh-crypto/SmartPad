import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase";
import { authErrorMessage } from "../authErrors";
import { colors } from "../theme";

export default function LoginScreen({ navigation }) {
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

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.header}>
        <Text style={styles.logo}>Smart<Text style={{ color: "#E9A08C" }}>Pad</Text></Text>
        <Text style={styles.tagline}>Theo dõi tư thế ngồi học của con, ngay trên điện thoại của bạn.</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.title}>Đăng nhập</Text>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="vd. me.linh@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <TextInput
          style={styles.input}
          placeholder="Ít nhất 6 ký tự"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={styles.button} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFF8F3" /> : <Text style={styles.buttonText}>Đăng nhập</Text>}
        </Pressable>

        <Pressable onPress={() => navigation.navigate("Register")}>
          <Text style={styles.link}>
            Chưa có tài khoản? <Text style={styles.linkBold}>Đăng ký</Text>
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  header: { backgroundColor: colors.ink, paddingTop: 80, paddingBottom: 36, paddingHorizontal: 28, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 },
  logo: { fontSize: 32, fontWeight: "700", color: colors.cream },
  tagline: { fontSize: 15, color: "#C9DCD9", marginTop: 8, lineHeight: 22 },
  form: { padding: 24, gap: 6 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink, marginTop: 8 },
  input: { borderWidth: 1, borderColor: "#CFC6B8", borderRadius: 14, padding: 14, fontSize: 15, backgroundColor: colors.card, color: colors.ink },
  error: { color: "#B42318", fontSize: 13, marginTop: 6 },
  button: { backgroundColor: colors.rust, padding: 15, borderRadius: 16, alignItems: "center", marginTop: 16 },
  buttonText: { color: "#FFF8F3", fontSize: 16, fontWeight: "600" },
  link: { textAlign: "center", marginTop: 18, color: colors.body, fontSize: 14 },
  linkBold: { color: colors.rust, fontWeight: "700" },
});