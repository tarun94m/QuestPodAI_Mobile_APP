import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing } from "@/src/theme";
import { EmptyState } from "@/src/widgets";

export default function Placement() {
  const { user } = useAuth();
  const router = useRouter();
  const [drives, setDrives] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ drives: any[] }>("/drives");
      setDrives(r.drives);
    } catch (e: any) { console.log(e.message); }
    setLoading(false);
    setRefresh(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const apply = async (id: string) => {
    try {
      await api(`/drives/${id}/apply`, { method: "POST" });
      Alert.alert("Applied!", "Your application is under review.");
      load();
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Placement Portal</Text>
        <Text style={styles.h2}>Live drives matched to your profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}
                  refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && drives.length === 0 ? <EmptyState title="No live drives" /> : null}

        {drives.map(d => {
          const eligibleDepts: string[] = d.eligibility?.departments || [];
          const eligible = eligibleDepts.length === 0 || eligibleDepts.includes(user?.department || "");
          return (
            <View key={d.id} style={styles.card} testID={`drive-${d.id}`}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <View style={styles.logo}>
                  <Text style={styles.logoText}>{d.company.slice(0, 2).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.company}>{d.company}</Text>
                  <Text style={styles.role}>{d.role}</Text>
                </View>
                <View style={[styles.matchBadge, { backgroundColor: d.applied ? colors.success + "18" : colors.brand + "18" }]}>
                  <Text style={[styles.matchText, { color: d.applied ? colors.success : colors.brand }]}>
                    {d.applied ? d.application?.match_score + "%" : "78%"}
                  </Text>
                </View>
              </View>
              <Text style={styles.jd} numberOfLines={2}>{d.jd}</Text>
              <View style={styles.metaRow}>
                <MetaChip icon="cash" text={d.ctc} />
                <MetaChip icon="map-marker" text={d.location || "Multiple"} />
                <MetaChip icon="calendar" text={`by ${d.deadline || "TBA"}`} />
              </View>
              {!eligible ? (
                <View style={styles.warnBox}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={16} color={colors.warning} />
                  <Text style={styles.warnText}>Not eligible: department mismatch</Text>
                </View>
              ) : null}
              {d.applied ? (
                <View style={[styles.applyBtn, { backgroundColor: colors.success + "18" }]}>
                  <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
                  <Text style={[styles.applyText, { color: colors.success }]}>Applied · {d.application?.status}</Text>
                </View>
              ) : (
                <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
                  <Pressable testID={`pay-and-apply-${d.id}`}
                             onPress={() => router.push({
                               pathname: "/pay",
                               params: {
                                 kind: "placement_processing",
                                 amount: "199",
                                 ref: `Drive-${d.company}`,
                                 title: `${d.company} · Processing fee`,
                               },
                             } as any)}
                             disabled={!eligible}
                             style={[styles.applyBtn, { flex: 1, backgroundColor: colors.warning }, !eligible && { opacity: 0.5 }]}>
                    <MaterialCommunityIcons name="credit-card-outline" size={16} color="#fff" />
                    <Text style={styles.applyText}>Pay ₹199 fee</Text>
                  </Pressable>
                  <Pressable testID={`apply-${d.id}`} onPress={() => apply(d.id)}
                             disabled={!eligible}
                             style={[styles.applyBtn, { flex: 1 }, !eligible && { backgroundColor: colors.border }]}>
                    <Text style={styles.applyText}>Apply</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MetaChip({ icon, text }: any) {
  return (
    <View style={styles.metaChip}>
      <MaterialCommunityIcons name={icon} size={12} color={colors.onSurface3} />
      <Text style={styles.metaText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: 26, fontWeight: "800", color: colors.onSurface },
  h2: { color: colors.onSurface3, fontSize: 13, marginTop: 2 },
  body: { padding: spacing.lg, paddingTop: 0 },
  card: {
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  logo: {
    width: 44, height: 44, borderRadius: radii.md, backgroundColor: colors.brand + "18",
    alignItems: "center", justifyContent: "center",
  },
  logoText: { fontWeight: "800", color: colors.brand },
  company: { fontSize: 15, fontWeight: "800", color: colors.onSurface },
  role: { fontSize: 12, color: colors.onSurface3 },
  matchBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  matchText: { fontSize: 12, fontWeight: "700" },
  jd: { fontSize: 12, color: colors.onSurface2, marginTop: spacing.sm },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  metaChip: {
    flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4,
    backgroundColor: colors.surface3, borderRadius: radii.pill,
  },
  metaText: { fontSize: 11, color: colors.onSurface3 },
  warnBox: {
    flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.sm,
    padding: spacing.sm, backgroundColor: colors.warning + "18", borderRadius: radii.md,
  },
  warnText: { fontSize: 11, color: colors.warning, fontWeight: "600" },
  applyBtn: {
    marginTop: spacing.md, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6,
  },
  applyText: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
