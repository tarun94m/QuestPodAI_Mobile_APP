import { Tabs, Redirect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/src/auth";
import { colors } from "@/src/theme";
import { Platform, View, ActivityIndicator } from "react-native";

export default function TabsLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }
  if (!user) return <Redirect href="/login" />;
  if (!user.profile_complete) return <Redirect href="/complete-profile" />;

  const role = user.role;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.onSurface3,
        tabBarStyle: {
          backgroundColor: colors.surface2,
          borderTopColor: colors.border,
          height: Platform.OS === "ios" ? 84 : 64,
          paddingBottom: Platform.OS === "ios" ? 24 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="index" options={{
        title: "Home",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="home-variant" size={size} color={color} />,
      }} />

      {/* Student & Teacher — Courses */}
      <Tabs.Screen name="courses" options={{
        href: role === "admin" ? null : "/courses",
        title: "Courses",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="book-open-variant" size={size} color={color} />,
      }} />

      {/* Student — AI Hub */}
      <Tabs.Screen name="ai" options={{
        href: role === "student" ? "/ai" : null,
        title: "AI Hub",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="robot-happy" size={size} color={color} />,
      }} />

      {/* Student — Placement */}
      <Tabs.Screen name="placement" options={{
        href: role === "student" ? "/placement" : null,
        title: "Placement",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="briefcase-outline" size={size} color={color} />,
      }} />

      {/* Teacher — Marks */}
      <Tabs.Screen name="marks" options={{
        href: role === "teacher" ? "/marks" : null,
        title: "Marks",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="clipboard-list-outline" size={size} color={color} />,
      }} />

      {/* Teacher — Attendance */}
      <Tabs.Screen name="attendance" options={{
        href: role === "teacher" ? "/attendance" : null,
        title: "Attendance",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="calendar-check" size={size} color={color} />,
      }} />

      {/* Admin — Analytics */}
      <Tabs.Screen name="analytics" options={{
        href: role === "admin" ? "/analytics" : null,
        title: "Analytics",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="chart-line" size={size} color={color} />,
      }} />

      {/* Admin — Users */}
      <Tabs.Screen name="users" options={{
        href: role === "admin" ? "/users" : null,
        title: "Users",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-group" size={size} color={color} />,
      }} />

      <Tabs.Screen name="profile" options={{
        title: "Profile",
        tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-circle" size={size} color={color} />,
      }} />
    </Tabs>
  );
}
