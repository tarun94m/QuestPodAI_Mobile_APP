import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing } from "@/src/theme";
import { StatCard } from "@/src/widgets";

export default function Profile() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  if (!user) return null;

  const logout = () => {
    const doLogout = async () => {
      await signOut();
      router.replace("/login");
    };
    if (Platform.OS === "web") {
      // Alert.alert is a no-op on react-native-web
      const w = (globalThis as any).window;
      if (w?.confirm?.("Log out? You will need to sign in again.")) {
        doLogout();
      }
      return;
    }
    Alert.alert("Log out?", "You will need to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: doLogout },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView>
        <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name.slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{user.role}</Text>
          </View>
          <Text style={styles.emailText}>{user.email}</Text>
        </LinearGradient>

        <View style={styles.body}>
          {user.role === "student" && (
            <View style={styles.stats}>
              <StatCard label="XP" value={user.xp || 0} sub={user.level || "Beginner"} color={colors.brand} />
              <StatCard label="Streak" value={`${user.streak || 0}d`} sub="Login streak" color={colors.warning} />
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Academic details</Text>
            <Info label="College" value={user.college} />
            <Info label="Institution ID" value={(user as any).institution_slug || "—"} />
            <Info label="Department" value={user.department} />
            {user.role === "student" && <>
              <Info label="Programme" value={user.programme || "—"} />
              <Info label="Semester" value={String(user.semester || "—")} />
              <Info label="Student ID" value={user.student_id || "—"} />
            </>}
            {user.role === "teacher" && <Info label="Employee ID" value={user.employee_id || "—"} />}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Menu</Text>
            <Row icon="bell-outline" label="Notifications" onPress={() => router.push("/notifications")} testID="menu-notifications" />
            <Row icon="calendar-check" label="My leaves" onPress={() => router.push("/leaves")} testID="menu-leaves" />
            {user.role === "student" && <Row icon="file-document-outline" label="Academic report" onPress={() => router.push("/report")} testID="menu-report" />}
            {user.role === "student" && <Row icon="school-outline" label="My timetable" onPress={() => router.push("/timetable")} testID="menu-timetable" />}
            <Row icon="bullhorn-outline" label="Announcements" onPress={() => router.push("/announcements")} testID="menu-announcements" />
          </View>

          <Pressable testID="logout-button" onPress={logout} style={styles.logout}>
            <MaterialCommunityIcons name="logout" size={20} color={colors.error} />
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>

          <Text style={styles.foot}>QuestPodAI v1.0 · Academic Intelligence Platform</Text>
          <View style={{ height: 40 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Info({ label, value }: any) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Row({ icon, label, onPress, testID }: any) {
  return (
    <Pressable onPress={onPress} testID={testID} style={styles.menuRow}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.brand} />
      <Text style={styles.menuLabel}>{label}</Text>
      <MaterialCommunityIcons name="chevron-right" size={18} color={colors.onSurface3} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  hero: { padding: spacing.xl, alignItems: "center", borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  avatar: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center", marginBottom: spacing.md,
  },
  avatarText: { fontSize: 36, fontWeight: "800", color: colors.brand },
  name: { color: "#fff", fontWeight: "800", fontSize: 20 },
  roleBadge: {
    backgroundColor: "rgba(255,255,255,0.22)", paddingHorizontal: 12, paddingVertical: 3,
    borderRadius: radii.pill, marginTop: 6,
  },
  roleText: { color: "#fff", fontWeight: "700", fontSize: 11, textTransform: "uppercase" },
  emailText: { color: "#fff", opacity: 0.9, fontSize: 12, marginTop: 6 },
  body: { padding: spacing.lg },
  stats: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg },
  section: {
    backgroundColor: colors.surface2, borderRadius: radii.lg, borderWidth: 1,
    borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md,
  },
  sectionTitle: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: spacing.md },
  infoRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  infoLabel: { color: colors.onSurface3, fontSize: 13 },
  infoValue: { color: colors.onSurface, fontWeight: "600", fontSize: 13, maxWidth: "60%", textAlign: "right" },
  menuRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  menuLabel: { flex: 1, fontSize: 14, color: colors.onSurface, fontWeight: "600" },
  logout: {
    marginTop: spacing.lg, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, padding: spacing.lg, borderRadius: radii.pill,
    backgroundColor: colors.error + "18", borderWidth: 1, borderColor: colors.error + "40",
  },
  logoutText: { color: colors.error, fontWeight: "700" },
  foot: { textAlign: "center", color: colors.onSurface3, fontSize: 11, marginTop: spacing.lg },
});
