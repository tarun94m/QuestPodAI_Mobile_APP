import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing, gradeFromPct } from "@/src/theme";
import { RingChart, GradeBadge } from "@/src/widgets";
import { exportPdf, reportHtml } from "@/src/pdf";

export default function AcademicReport() {
  const router = useRouter();
  const { user } = useAuth();
  const [marks, setMarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ marks: any[] }>(`/marks/student/${user?.user_id}`).then(r => { setMarks(r.marks); setLoading(false); }).catch(() => setLoading(false));
  }, [user]);

  const byCourse: Record<string, any[]> = {};
  marks.forEach(m => { (byCourse[m.course_id] ||= []).push(m); });

  const totalPct = marks.length
    ? Math.round(marks.reduce((s, m) => s + (m.marks_obtained / m.max_marks) * 100, 0) / marks.length)
    : 0;
  const attendancePct = 82; // mock aggregate
  const combined = Math.round(totalPct * 0.6 + attendancePct * 0.4);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Academic Report</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}

        <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.hero}>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.meta}>{user?.programme} · Semester {user?.semester}</Text>
          <Text style={styles.meta}>{user?.college}</Text>
        </LinearGradient>

        <View style={styles.standing}>
          <RingChart pct={combined} size={130} color={colors.brand} label="overall" />
          <View style={{ flex: 1, marginLeft: spacing.lg }}>
            <Text style={styles.standingTitle}>Overall standing</Text>
            <Text style={styles.standingText}>
              {combined >= 80 ? "Distinction" : combined >= 60 ? "First Class" : combined >= 40 ? "Pass" : "At Risk"}
            </Text>
            <View style={{ flexDirection: "row", marginTop: 8, gap: 6 }}>
              <GradeBadge pct={totalPct} size={34} />
            </View>
          </View>
        </View>

        <View style={styles.aiCard}>
          <MaterialCommunityIcons name="lightbulb" size={22} color={colors.warning} />
          <Text style={styles.aiText}>
            {combined >= 75
              ? `Great work! Focus on maintaining consistency — you're in the top 25% of your batch.`
              : `Your attendance is your biggest risk factor. Attend the next 5 classes to stay above 75%.`}
          </Text>
        </View>

        <Text style={styles.section}>Per-course performance</Text>
        {Object.entries(byCourse).map(([cid, list]) => {
          const avg = list.reduce((s, m) => s + (m.marks_obtained / m.max_marks) * 100, 0) / list.length;
          return (
            <View key={cid} style={styles.courseCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.courseName}>{list[0].student_name ? "" : ""}{cid.replace("course_", "").toUpperCase()}</Text>
                <View style={styles.progressWrap}>
                  <View style={[styles.progressBar, { width: `${avg}%`, backgroundColor: colors.brand }]} />
                </View>
                <Text style={styles.courseMeta}>{Math.round(avg)}% avg · {list.length} exams</Text>
              </View>
              <GradeBadge pct={avg} size={40} />
            </View>
          );
        })}

        <View style={styles.actionBar}>
          <Pressable testID="report-share-button"
                     onPress={() => exportPdf(reportHtml(user, marks, combined, totalPct), "questpodai-report")}
                     style={styles.actionBtn}>
            <MaterialCommunityIcons name="share-variant" size={18} color={colors.brand} />
            <Text style={styles.actionText}>Share</Text>
          </Pressable>
          <Pressable testID="report-download-button"
                     onPress={() => exportPdf(reportHtml(user, marks, combined, totalPct), "questpodai-report")}
                     style={[styles.actionBtn, { backgroundColor: colors.brand }]}>
            <MaterialCommunityIcons name="download" size={18} color="#fff" />
            <Text style={[styles.actionText, { color: "#fff" }]}>Download PDF</Text>
          </Pressable>
        </View>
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
  hero: { padding: spacing.xl, borderRadius: radii.lg, marginBottom: spacing.lg },
  name: { color: "#fff", fontSize: 22, fontWeight: "800" },
  meta: { color: "#fff", opacity: 0.9, fontSize: 13, marginTop: 4 },
  standing: {
    flexDirection: "row", alignItems: "center", padding: spacing.lg,
    backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  standingTitle: { color: colors.onSurface3, fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  standingText: { color: colors.onSurface, fontSize: 22, fontWeight: "800", marginTop: 4 },
  aiCard: {
    marginTop: spacing.lg, padding: spacing.lg, flexDirection: "row", gap: spacing.md,
    backgroundColor: colors.warning + "12", borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.warning + "30",
  },
  aiText: { flex: 1, color: colors.onSurface2, fontSize: 13, lineHeight: 18 },
  section: { fontWeight: "700", color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md, fontSize: 15 },
  courseCard: {
    flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  courseName: { color: colors.onSurface, fontWeight: "700" },
  progressWrap: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  progressBar: { height: 6, borderRadius: 3 },
  courseMeta: { color: colors.onSurface3, fontSize: 12, marginTop: 4 },
  actionBar: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xl },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    padding: spacing.md, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.brand,
    backgroundColor: colors.surface2,
  },
  actionText: { color: colors.brand, fontWeight: "700" },
});
