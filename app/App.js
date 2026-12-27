import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged } from "firebase/auth";
import { useFonts } from "expo-font";
import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from "@expo-google-fonts/nunito";
import { Baloo2_700Bold, Baloo2_800ExtraBold } from "@expo-google-fonts/baloo-2";
import { auth } from "./firebase";
import { colors } from "./src/theme";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import MainTabs from "./src/navigation/MainTabs";
import ProfileScreen from "./src/screens/ProfileScreen";
import PairScreen from "./src/screens/PairScreen";
import TeenScreen from "./src/screens/TeenScreen";
import { PremiumIntroScreen, PremiumKidsScreen, PremiumAnalyzingScreen, PremiumHomeScreen } from "./src/screens/PremiumScreens";
import { FamilyProvider } from "./src/data/FamilyContext";

const Stack = createNativeStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  // Nạp font bản 2: Nunito (nội dung) + Baloo 2 (tiêu đề, số). Tên khớp với fonts trong theme.js
  const [fontsLoaded, fontError] = useFonts({
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
  });

  useEffect(() => {
    // Firebase báo mỗi khi đăng nhập / đăng xuất
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setChecking(false);
    });
    return unsubscribe;
  }, []);

  // Chờ kiểm tra đăng nhập và nạp font xong (nạp font lỗi thì vẫn chạy với font mặc định)
  if (checking || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#E3D3FF" }}>
        <ActivityIndicator size="large" color={colors.purple} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {/* Mặc định chữ tối; màn nào cần khác (vd. Login) sẽ tự đặt lại */}
      <StatusBar style="dark" />
      {user ? (
        // Đã đăng nhập: FamilyProvider mở kết nối dữ liệu gia đình, chia sẻ cho mọi màn bên trong.
        // key = uid: đổi tài khoản thì tạo lại từ đầu, không lẫn dữ liệu tài khoản cũ.
        <FamilyProvider key={user.uid}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Main" component={MainTabs} />
            {/* Các màn mở toàn màn hình (không có thanh tab) */}
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Pair" component={PairScreen} />
            <Stack.Screen name="Teen" component={TeenScreen} />
            {/* Premium (bản trình diễn): Intro → Kids → Analyzing → PremiumHome */}
            <Stack.Screen name="PremiumIntro" component={PremiumIntroScreen} />
            <Stack.Screen name="PremiumKids" component={PremiumKidsScreen} />
            <Stack.Screen name="PremiumAnalyzing" component={PremiumAnalyzingScreen} />
            <Stack.Screen name="PremiumHome" component={PremiumHomeScreen} />
          </Stack.Navigator>
        </FamilyProvider>
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}