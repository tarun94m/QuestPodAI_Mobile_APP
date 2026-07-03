import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { StatCard, RingChart, SectionHeader } from "@/src/widgets";

export default function Analytics() {
  const [k, setK] = useState<any>({});
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api("/analytics/overview").then(d => { setK(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Analytics</Text>
        <Text style={styles.h2}>Institution-wide overview</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        <View style={styles.row}><StatCard label="Students" value={k.total_students ?? 0} color={colors.brand} />
                                 <StatCard label="Teachers" value={k.total_teachers ?? 0} color={colors.brand2} /></View>
        <View style={styles.row}><StatCard label="Courses" value={k.total_courses ?? 0} color={colors.brand3} />
                                 <StatCard label="Enrollments" value={k.total_enrollments ?? 0} color={colors.info} /></View>
        <View style={styles.row}><StatCard label="Drives" value={k.total_drives ?? 0} color={colors.warning} />
                                 <StatCard label="Applications" value={k.total_applications ?? 0} color={colors.brand} /></View>

        <SectionHeader title="Platform performance" />
        <View style={styles.perfCard}>
          <RingChart pct={k.avg_quiz_score ?? 0} size={110} color={colors.brand} label="Avg quiz" />
          <RingChart pct={k.placement_rate ?? 0} size={110} color={colors.brand3} label="Placement" />
        </View>

        <SectionHeader title="Pending" />
        <View style={styles.pendingCard}>
          <Text style={styles.pendingText}>{k.pending_leaves ?? 0} leave requests await approval</Text>
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: 26, fontWeight: "800", color: colors.onSurface },
  h2: { color: colors.onSurface3, fontSize: 13 },
  body: { padding: spacing.lg, paddingTop: 0 },
  row: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  perfCard: {
    padding: spacing.lg, flexDirection: "row", justifyContent: "space-around",
    backgroundColor: colors.surface2, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border,
  },
  pendingCard: {
    padding: spacing.lg, backgroundColor: colors.warning + "18",
    borderRadius: radii.lg, borderWidth: 1, borderColor: colors.warning + "40",
  },
  pendingText: { color: colors.warning, fontWeight: "700" },
});
