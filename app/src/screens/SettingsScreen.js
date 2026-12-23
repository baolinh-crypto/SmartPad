import { View, Text, Pressable, StyleSheet } from "react-native";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase";
import { colors } from "../theme";

export default function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cài đặt</Text>
      <Text style={styles.email}>Đang đăng nhập: {auth.currentUser?.email}</Text>
      <Pressable style={styles.logout} onPress={() => signOut(auth)}>
        <Text style={styles.logoutText}>Đăng xuất</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream, padding: 20, paddingTop: 60, gap: 12 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink },
  email: { fontSize: 14, color: colors.body },
  logout: { borderWidth: 1, borderColor: "#E9A08C", padding: 14, borderRadius: 14, alignItems: "center", marginTop: 12 },
  logoutText: { color: colors.rust, fontWeight: "600", fontSize: 15 },
});