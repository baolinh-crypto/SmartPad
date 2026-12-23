import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme";
import HomeScreen from "../screens/HomeScreen";
import AlertsScreen from "../screens/AlertsScreen";
import RewardsScreen from "../screens/RewardsScreen";
import StatsScreen from "../screens/StatsScreen";
import SettingsScreen from "../screens/SettingsScreen";

const Tab = createBottomTabNavigator();

const icons = {
  Home: "home-outline",
  Alerts: "notifications-outline",
  Rewards: "star-outline",
  Stats: "bar-chart-outline",
  Settings: "settings-outline",
};

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.rust,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 64, paddingBottom: 8 },
        tabBarIcon: ({ color, size }) => <Ionicons name={icons[route.name]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: "Trang chủ" }} />
      <Tab.Screen name="Alerts" component={AlertsScreen} options={{ title: "Cảnh báo" }} />
      <Tab.Screen name="Rewards" component={RewardsScreen} options={{ title: "Sao thưởng" }} />
      <Tab.Screen name="Stats" component={StatsScreen} options={{ title: "Thống kê" }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: "Cài đặt" }} />
    </Tab.Navigator>
  );
}