import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip, EmptyState } from "@/src/widgets";

const STAGES = ["applied", "shortlisted", "offer_sent", "fee_paid", "enrolled"];
const STAGE_COLOR: Record<string, string> = {
  applied: colors.info, shortlisted: colors.brand, offer_sent: colors.warning,
  fee_paid: colors.brand2, enrolled: colors.success, rejected: colors.error,
};

export default function AdmissionsAdmin() {
  const router = useRouter();
  const [stage, setStage] = useState<string>("");
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ admissions: any[] }>(`/admissions/all${stage ? `?stage=${stage}` : ""}`);
      setAdmissions(r.admissions);
    } catch (e: any) { console.log(e); }
    setLoading(false); setRefresh(false);
  }, [stage]);
  useEffect(() => { load(); }, [load]);

  const advance = async (adm: any) => {
    const idx = STAGES.indexOf(adm.stage);
    const next = STAGES[idx + 1];
    if (!next) return Alert.alert("Already at final stage");
    try {
      await api(`/admissions/${adm.id}/advance`, {
        method: "POST",
        body: JSON.stringify({ stage: next }),
      });
      load();
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Admissions Pipeline</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip label="All" active={!stage} onPress={() => setStage("")} testID="adm-filter-all" />
        {STAGES.map(s => (
          <Chip key={s} label={s.replace("_", " ")}
                active={stage === s} onPress={() => setStage(s)}
                testID={`adm-filter-${s}`} />
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body}
                  refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && admissions.length === 0 ? <EmptyState title="No applications" /> : null}

        {admissions.map(a => (
          <View key={a.id} style={styles.card} testID={`adm-admin-${a.id}`}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{a.user_name}</Text>
              <Text style={styles.prog}>{a.programme}</Text>
              <Text style={styles.meta}>{a.college} · {a.user_email}</Text>
              {a.receipt ? <Text style={styles.rec}>Receipt: {a.receipt}</Text> : null}
            </View>
            <View style={{ alignItems: "flex-end", gap: spacing.sm }}>
              <View style={[styles.badge, { backgroundColor: (STAGE_COLOR[a.stage] || colors.info) + "22" }]}>
                <Text style={[styles.badgeText, { color: STAGE_COLOR[a.stage] || colors.info }]}>
                  {a.stage.replace("_", " ")}
                </Text>
              </View>
              {a.stage !== "enrolled" && a.stage !== "rejected" && (
                <Pressable testID={`adm-advance-${a.id}`} onPress={() => advance(a)}
                           style={styles.advanceBtn}>
                  <Text style={styles.advanceText}>Advance</Text>
                  <MaterialCommunityIcons name="chevron-right" size={16} color={colors.brand} />
                </Pressable>
              )}
            </View>
          </View>
        ))}
        <View style={{ height: 40 }} />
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
    flexDirection: "row", gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  name: { fontWeight: "800", color: colors.onSurface },
  prog: { color: colors.brand, fontSize: 12, marginTop: 2, fontWeight: "600" },
  meta: { color: colors.onSurface3, fontSize: 11, marginTop: 2 },
  rec: { color: colors.success, fontSize: 11, marginTop: 4, fontWeight: "600" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  badgeText: { fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  advanceBtn: {
    flexDirection: "row", alignItems: "center", gap: 2,
    borderWidth: 1, borderColor: colors.brand, borderRadius: radii.pill,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  advanceText: { color: colors.brand, fontWeight: "700", fontSize: 11 },
});
