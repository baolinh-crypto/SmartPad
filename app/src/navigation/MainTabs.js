import { View, Text, Pressable, StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, text, shadows } from "../theme";
import HomeScreen from "../screens/HomeScreen";
import AlertsScreen from "../screens/AlertsScreen";
import RewardsScreen from "../screens/RewardsScreen";
import SkinsScreen from "../screens/SkinsScreen";
import StatsScreen from "../screens/StatsScreen";
import SettingsScreen from "../screens/SettingsScreen";
import DeviceScreen from "../screens/DeviceScreen";

const Tab = createBottomTabNavigator();
const SettingsStack = createNativeStackNavigator();
const RewardsStack = createNativeStackNavigator();

// Mỗi tab một màu biểu tượng (design/v2/README: "Màu mè hơn")
const TABS = {
  Home: { icon: "home-outline", color: "#E8346F" },
  Alerts: { icon: "notifications-outline", color: "#E86A00" },
  Rewards: { icon: "medal-outline", color: "#B98200" },
  Stats: { icon: "bar-chart-outline", color: "#1689C4" },
  Settings: { icon: "settings-outline", color: "#1E9A4C" },
};

// Màn con nằm trong tab → thanh tab vẫn hiện (Bộ sưu tập vỏ đệm thuộc tab Huy hiệu, Đệm thuộc Cài đặt)
function SettingsTab() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
      <SettingsStack.Screen name="SettingsHome" component={SettingsScreen} />
      <SettingsStack.Screen name="Device" component={DeviceScreen} />
    </SettingsStack.Navigator>
  );
}
function RewardsTab() {
  return (
    <RewardsStack.Navigator screenOptions={{ headerShown: false }}>
      <RewardsStack.Screen name="RewardsHome" component={RewardsScreen} />
      <RewardsStack.Screen name="Skins" component={SkinsScreen} />
    </RewardsStack.Navigator>
  );
}

// Thanh tab nổi: bo 26, cách mép 12, tab đang chọn là viên kẹo tím chữ trắng
function FloatingTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { bottom: insets.bottom + 12 }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const tab = TABS[route.name];
          const onPress = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (event.defaultPrevented) return;
            if (!focused) navigation.navigate(route.name);
            // Bấm lại tab đang mở → về màn đầu của tab (vd. từ Bộ sưu tập về Huy hiệu)
            else if (route.state?.index > 0) navigation.navigate(route.name, { screen: route.state.routeNames[0] });
          };
          const content = (
            <>
              <Ionicons name={tab.icon} size={22} color={focused ? "#FFFFFF" : tab.color} />
              <Text style={text(10, "bold", focused ? "#FFFFFF" : colors.muted)} numberOfLines={1}>{options.title}</Text>
            </>
          );
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.title}
              style={{ flex: 1 }}
            >
              {focused ? (
                <LinearGradient colors={["#A48FFF", "#6C4DFF"]} style={[styles.item, styles.itemActive]}>{content}</LinearGradient>
              ) : (
                <View style={styles.item}>{content}</View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: "Trang chủ" }} />
      <Tab.Screen name="Alerts" component={AlertsScreen} options={{ title: "Cảnh báo" }} />
      <Tab.Screen name="Rewards" component={RewardsTab} options={{ title: "Huy hiệu" }} />
      <Tab.Screen name="Stats" component={StatsScreen} options={{ title: "Thống kê" }} />
      <Tab.Screen name="Settings" component={SettingsTab} options={{ title: "Cài đặt" }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 12, right: 12 },
  bar: {
    height: 70, padding: 7, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.96)",
    flexDirection: "row", gap: 4, alignItems: "center", boxShadow: shadows.nav,
  },
  item: { height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", gap: 2 },
  itemActive: { boxShadow: "0px 4px 0px #4528C9, 0px 8px 14px rgba(74,47,208,0.3)" },
});
