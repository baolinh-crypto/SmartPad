import { View, Text, StyleSheet } from "react-native";
import { colors } from "../theme";

export default function RewardsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sao thưởng</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream, padding: 20, paddingTop: 60 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink },
});