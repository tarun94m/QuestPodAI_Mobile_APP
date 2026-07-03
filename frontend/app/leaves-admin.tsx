import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { EmptyState, Chip } from "@/src/widgets";

export default function LeavesAdmin() {
  const router = useRouter();
  const [leaves, setLeaves] = useState<any[]>([]);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected">("pending");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ leaves: any[] }>(`/leaves?status=${filter}`);
      setLeaves(r.leaves);
    } catch {}
    setLoading(false); setRefresh(false);
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const decide = async (id: string, status: "approved" | "rejected") => {
    try {
      await api(`/leaves/${id}/decide`, { method: "POST", body: JSON.stringify({ status, remarks: "" }) });
      load();
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Leave approvals</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip label="Pending" active={filter === "pending"} onPress={() => setFilter("pending")} testID="filter-pending" />
        <Chip label="Approved" active={filter === "approved"} onPress={() => setFilter("approved")} testID="filter-approved" />
        <Chip label="Rejected" active={filter === "rejected"} onPress={() => setFilter("rejected")} testID="filter-rejected" />
      </ScrollView>
      <ScrollView contentContainerStyle={styles.body}
                  refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && leaves.length === 0 ? <EmptyState title="Nothing here" /> : null}
        {leaves.map(l => (
          <View key={l.id} style={styles.card} testID={`admin-lv-${l.id}`}>
            <Text style={styles.name}>{l.applicant_name} <Text style={styles.role}>({l.applicant_role})</Text></Text>
            <Text style={styles.meta}>{l.leave_type} · {l.from_date} → {l.to_date}</Text>
            <Text style={styles.reason}>{l.reason}</Text>
            {filter === "pending" && (
              <View style={styles.actions}>
                <Pressable testID={`approve-${l.id}`} onPress={() => decide(l.id, "approved")}
                           style={[styles.actionBtn, { backgroundColor: colors.success }]}>
                  <Text style={styles.actionText}>Approve</Text>
                </Pressable>
                <Pressable testID={`reject-${l.id}`} onPress={() => decide(l.id, "rejected")}
                           style={[styles.actionBtn, { backgroundColor: colors.error }]}>
                  <Text style={styles.actionText}>Reject</Text>
                </Pressable>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 22, fontWeight: "800", color: colors.onSurface },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md },
  body: { padding: spacing.lg, paddingTop: 0 },
  card: {
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  name: { fontWeight: "800", color: colors.onSurface, fontSize: 15 },
  role: { color: colors.onSurface3, fontSize: 12, fontWeight: "600" },
  meta: { color: colors.onSurface3, fontSize: 12, marginTop: 4 },
  reason: { color: colors.onSurface2, fontSize: 13, marginTop: 6 },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: radii.pill, alignItems: "center" },
  actionText: { color: "#fff", fontWeight: "700" },
});
