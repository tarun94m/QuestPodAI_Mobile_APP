import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing } from "@/src/theme";

export default function AICoach() {
  const router = useRouter();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setBusy(true);
    try {
      const marks = await api<{ marks: any[] }>(`/marks/student/${user?.user_id}`);
      const recent = marks.marks.map(m => ({ subject: m.course_id, pct: Math.round((m.marks_obtained / m.max_marks) * 100) }));
      const r = await api<{ raw: string }>("/ai/coach", {
        method: "POST",
        body: JSON.stringify({ subjects: [], recent_scores: recent }),
      });
      try {
        const clean = r.raw.replace(/```json|```/g, "").trim();
        setData(JSON.parse(clean));
      } catch { setData({ top_recommendation: r.raw.slice(0, 300), study_plan: [], weak_subjects: [], predicted: [] }); }
    } catch (e: any) { Alert.alert("AI error", e.message); }
    setBusy(false);
  };

  useEffect(() => { generate(); /* eslint-disable-next-line */ }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>AI Academic Coach</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <LinearGradient colors={[colors.brand2, colors.brand]} style={styles.hero}>
          <MaterialCommunityIcons name="brain" size={28} color="#fff" />
          <Text style={styles.heroTitle}>Your plan for today</Text>
          <Text style={styles.heroSub}>{data?.top_recommendation || (busy ? "Analysing your progress…" : "Generating…")}</Text>
        </LinearGradient>

        {busy && <ActivityIndicator color={colors.brand} style={{ marginTop: 40 }} />}

        {data?.study_plan?.length ? (
          <>
            <Text style={styles.section}>7-day study plan</Text>
            {data.study_plan.map((p: any, i: number) => (
              <View key={i} style={styles.planCard}>
                <View style={styles.dayBadge}><Text style={styles.dayText}>{p.day || `Day ${i + 1}`}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.planTitle}>{p.subject} · {p.topic}</Text>
                  <Text style={styles.planReason}>{p.reason}</Text>
                  {p.duration_minutes ? <Text style={styles.planMeta}>{p.duration_minutes} min</Text> : null}
                </View>
              </View>
            ))}
          </>
        ) : null}

        {data?.weak_subjects?.length ? (
          <>
            <Text style={styles.section}>Weak areas</Text>
            {data.weak_subjects.map((w: any, i: number) => (
              <View key={i} style={styles.weakCard}>
                <Text style={styles.weakSubject}>{w.subject}</Text>
                <View style={styles.urgency}>
                  <View style={[styles.urgencyBar, { width: `${(w.urgency || 5) * 10}%`, backgroundColor: colors.error }]} />
                </View>
              </View>
            ))}
          </>
        ) : null}

        {data?.predicted?.length ? (
          <>
            <Text style={styles.section}>Predicted next scores</Text>
            {data.predicted.map((p: any, i: number) => (
              <View key={i} style={styles.predRow}>
                <Text style={styles.predSubject}>{p.subject}</Text>
                <Text style={styles.predScore}>{p.predicted_percent}%</Text>
              </View>
            ))}
          </>
        ) : null}

        <Pressable testID="regenerate-plan" onPress={generate} disabled={busy}
                   style={styles.regenBtn}>
          <MaterialCommunityIcons name="refresh" size={18} color={colors.brand} />
          <Text style={styles.regenText}>{busy ? "Analysing…" : "Regenerate plan"}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 22, fontWeight: "800", color: colors.onSurface },
  body: { padding: spacing.lg },
  hero: { padding: spacing.xl, borderRadius: radii.lg },
  heroTitle: { color: "#fff", fontSize: 18, fontWeight: "800", marginTop: spacing.sm },
  heroSub: { color: "#fff", opacity: 0.95, marginTop: 4, fontSize: 13, lineHeight: 18 },
  section: { fontWeight: "700", color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md, fontSize: 15 },
  planCard: {
    flexDirection: "row", gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  dayBadge: {
    width: 60, height: 60, borderRadius: radii.md, backgroundColor: colors.brand + "18",
    alignItems: "center", justifyContent: "center",
  },
  dayText: { color: colors.brand, fontWeight: "800", fontSize: 12, textAlign: "center" },
  planTitle: { color: colors.onSurface, fontWeight: "700", fontSize: 14 },
  planReason: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
  planMeta: { color: colors.brand, fontSize: 11, marginTop: 4, fontWeight: "600" },
  weakCard: {
    padding: spacing.md, backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  weakSubject: { color: colors.onSurface, fontWeight: "700", marginBottom: 6 },
  urgency: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden" },
  urgencyBar: { height: 6 },
  predRow: {
    flexDirection: "row", justifyContent: "space-between", padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  predSubject: { color: colors.onSurface, fontWeight: "600" },
  predScore: { color: colors.brand, fontWeight: "800" },
  regenBtn: {
    marginTop: spacing.xl, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 12, borderRadius: radii.pill,
    borderWidth: 1, borderColor: colors.brand,
  },
  regenText: { color: colors.brand, fontWeight: "700" },
});
