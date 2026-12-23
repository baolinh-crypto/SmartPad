import { View, Text, Pressable, StyleSheet } from "react-native";
import { colors } from "../theme";

export default function LoginScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>Smart<Text style={{ color: colors.rust }}>Pad</Text></Text>
      <Pressable style={styles.button} onPress={() => navigation.replace("Main")}>
        <Text style={styles.buttonText}>Đăng nhập (tạm)</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream, justifyContent: "center", padding: 24 },
  logo: { fontSize: 32, fontWeight: "700", color: colors.ink, marginBottom: 32 },
  button: { backgroundColor: colors.rust, padding: 15, borderRadius: 16, alignItems: "center" },
  buttonText: { color: "#FFF8F3", fontSize: 16, fontWeight: "600" },
});