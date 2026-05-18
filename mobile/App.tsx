import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LoginScreen from "./src/screens/LoginScreen";
import AdminDashboard from "./src/screens/AdminDashboard";
import AdminMenuScreen from "./src/screens/AdminMenuScreen";
import AdminQRScreen from "./src/screens/AdminQRScreen";
import KitchenScreen from "./src/screens/KitchenScreen";

export type RootStackParamList = {
  Login: undefined;
  AdminDashboard: { username: string };
  AdminMenu: undefined;
  AdminQR: undefined;
  Kitchen: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerStyle: { backgroundColor: "#c0392b" },
          headerTintColor: "white",
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: "Sign in" }} />
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} options={{ title: "Admin" }} />
        <Stack.Screen name="AdminMenu" component={AdminMenuScreen} options={{ title: "Manage Menu" }} />
        <Stack.Screen name="AdminQR" component={AdminQRScreen} options={{ title: "QR Codes" }} />
        <Stack.Screen name="Kitchen" component={KitchenScreen} options={{ title: "Kitchen" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
