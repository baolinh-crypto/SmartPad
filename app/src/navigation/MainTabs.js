import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors, text } from "../theme";
import HomeScreen from "../screens/HomeScreen";
import AlertsScreen from "../screens/AlertsScreen";
import RewardsScreen from "../screens/RewardsScreen";
import StatsScreen from "../screens/StatsScreen";
import SettingsScreen from "../screens/SettingsScreen";
import DeviceScreen from "../screens/DeviceScreen";

const Tab = createBottomTabNavigator();
const SettingsStack = createNativeStackNavigator();

const icons = {
  Home: "home-outline",
  Alerts: "notifications-outline",
  Rewards: "star-outline",
  Stats: "bar-chart-outline",
  Settings: "settings-outline",
};

// Tab Cài đặt có màn con "Đệm": để trong tab thì thanh tab vẫn hiện (giống thiết kế Device)
function SettingsTab() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
      <SettingsStack.Screen name="SettingsHome" component={SettingsScreen} />
      <SettingsStack.Screen name="Device" component={DeviceScreen} />
    </SettingsStack.Navigator>
  );
}

export default function MainTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.rust,
        tabBarInactiveTintColor: colors.muted,
        // Số đo theo thiết kế: cao 72, viền trên, nền card (cộng thêm vùng thanh điều hướng của máy)
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 72 + insets.bottom,
          paddingTop: 10,
          paddingBottom: insets.bottom + 10,
        },
        tabBarIcon: ({ color }) => <Ionicons name={icons[route.name]} size={22} color={color} />,
        tabBarLabel: ({ focused, color, children }) => (
          <Text style={[text(11, focused ? "semibold" : "regular", color), { marginTop: 2 }]}>{children}</Text>
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: "Trang chủ" }} />
      <Tab.Screen name="Alerts" component={AlertsScreen} options={{ title: "Cảnh báo" }} />
      <Tab.Screen name="Rewards" component={RewardsScreen} options={{ title: "Sao thưởng" }} />
      <Tab.Screen name="Stats" component={StatsScreen} options={{ title: "Thống kê" }} />
      <Tab.Screen name="Settings" component={SettingsTab} options={{ title: "Cài đặt" }} />
    </Tab.Navigator>
  );
}
