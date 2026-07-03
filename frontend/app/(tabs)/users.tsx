import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip } from "@/src/widgets";

export default function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<"" | "student" | "teacher" | "admin">("");

  useEffect(() => {
    api<{ users: any[] }>(`/users${role ? `?role=${role}` : ""}`).then(r => { setUsers(r.users); setLoading(false); })
      .catch(() => setLoading(false));
  }, [role]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Users</Text>
        <Text style={styles.h2}>{users.length} accounts</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip label="All" active={!role} onPress={() => setRole("")} testID="user-filter-all" />
        <Chip label="Students" active={role === "student"} onPress={() => setRole("student")} testID="user-filter-student" />
        <Chip label="Teachers" active={role === "teacher"} onPress={() => setRole("teacher")} testID="user-filter-teacher" />
        <Chip label="Admins" active={role === "admin"} onPress={() => setRole("admin")} testID="user-filter-admin" />
      </ScrollView>
      <ScrollView contentContainerStyle={styles.body}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {users.map(u => (
          <View key={u.user_id} style={styles.card}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{u.name.slice(0, 1)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{u.name}</Text>
              <Text style={styles.email}>{u.email}</Text>
              <Text style={styles.meta}>{u.department} · {u.college}</Text>
            </View>
            <View style={[styles.roleBadge, { backgroundColor: roleColor(u.role) + "22" }]}>
              <Text style={[styles.roleText, { color: roleColor(u.role) }]}>{u.role}</Text>
            </View>
          </View>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const roleColor = (r: string) => r === "admin" ? colors.brand2 : r === "teacher" ? colors.brand3 : colors.brand;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: 26, fontWeight: "800", color: colors.onSurface },
  h2: { color: colors.onSurface3, fontSize: 13 },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md },
  body: { padding: spacing.lg, paddingTop: 0 },
  card: {
    flexDirection: "row", alignItems: "center", padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm, gap: spacing.md,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brand + "18",
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontWeight: "800", color: colors.brand },
  name: { fontWeight: "700", color: colors.onSurface },
  email: { fontSize: 12, color: colors.onSurface3 },
  meta: { fontSize: 11, color: colors.onSurface3, marginTop: 2 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  roleText: { fontSize: 11, fontWeight: "700", textTransform: "capitalize" },
});
