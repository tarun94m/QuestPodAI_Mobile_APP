import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/auth";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { RingChart, StatCard, SectionHeader } from "@/src/widgets";

export default function Home() {
  const { user } = useAuth();
  const role = user!.role;
  if (role === "student") return <StudentHome />;
  if (role === "teacher") return <TeacherHome />;
  return <AdminHome />;
}

function TopBar({ subtitle }: { subtitle: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const firstName = (user?.name || "").split(" ")[0] || "there";
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return (
    <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.hero}>
      <View style={{ flex: 1 }}>
        <Text style={styles.greet}>{greet},</Text>
        <Text style={styles.name}>{firstName}</Text>
        <Text style={styles.sub}>{subtitle}</Text>
      </View>
      <Pressable testID="notifications-button" onPress={() => router.push("/notifications")} style={styles.bell}>
        <MaterialCommunityIcons name="bell-outline" size={22} color="#fff" />
      </Pressable>
    </LinearGradient>
  );
}

function StudentHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [data, setData] = useState<any>({ marks: [], announcements: [], drives: [], quizzes: [] });
  const [refresh, setRefresh] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [marks, anns, drives, quizzes, courses] = await Promise.all([
        api<{ marks: any[] }>(`/marks/student/${(await api<{ user: any }>("/auth/me")).user.user_id}`),
        api<{ announcements: any[] }>("/announcements"),
        api<{ drives: any[] }>("/drives"),
        api<{ quizzes: any[] }>("/quizzes"),
        api<{ courses: any[] }>("/courses"),
      ]);
      setData({ marks: marks.marks, announcements: anns.announcements, drives: drives.drives, quizzes: quizzes.quizzes, courses: courses.courses });
    } catch (e) { console.log(e); }
    setLoading(false);
    setRefresh(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const marks = data.marks || [];
  const avgPct = marks.length
    ? Math.round(marks.reduce((s: number, m: any) => s + (m.marks_obtained / m.max_marks) * 100, 0) / marks.length)
    : 0;
  const attendance = 82;
  const enrolled = (data.courses || []).filter((c: any) => c.enrolled).length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <TopBar subtitle="Here is what matters today." />
      <ScrollView contentContainerStyle={styles.body}
                  refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}>
        {loading ? <ActivityIndicator color={colors.brand} style={{ marginTop: 40 }} /> : null}

        {/* AI Coach card */}
        <Pressable testID="ai-coach-card" onPress={() => router.push("/ai")} style={styles.aiCard}>
          <LinearGradient colors={[colors.brand2, colors.brand]} style={styles.aiGradient}>
            <MaterialCommunityIcons name="robot-happy" size={28} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={styles.aiTitle}>AI Coach recommendation</Text>
              <Text style={styles.aiText}>
                {avgPct < 60 ? "Focus on Data Structures — your recent average is below 60%." :
                 "Great progress! Try a mock interview to strengthen career readiness."}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color="#fff" />
          </LinearGradient>
        </Pressable>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard label="Attendance" value={`${attendance}%`} sub="Semester so far" color={colors.brand3} testID="stat-attendance" />
          <StatCard label="Avg marks" value={`${avgPct}%`} sub={`${marks.length} exams`} color={colors.brand} testID="stat-marks" />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Courses" value={enrolled} sub="Enrolled" color={colors.brand2} testID="stat-courses" />
          <StatCard label="XP" value={user?.xp || 0} sub={user?.level || "Beginner"} color={colors.warning} testID="stat-xp" />
        </View>

        {/* Quick actions */}
        <SectionHeader title="Quick actions" />
        <View style={styles.quickRow}>
          <QuickAction icon="clipboard-text-outline" label="Take quiz" onPress={() => router.push("/quizzes")} testID="qa-quiz" />
          <QuickAction icon="microphone" label="Interview" onPress={() => router.push("/interview")} testID="qa-interview" />
          <QuickAction icon="file-document-outline" label="Report" onPress={() => router.push("/report")} testID="qa-report" />
          <QuickAction icon="file-account-outline" label="Resume" onPress={() => router.push("/resume")} testID="qa-resume" />
        </View>

        {/* Announcements */}
        <SectionHeader title="Announcements" action="See all" onAction={() => router.push("/announcements")} />
        {data.announcements.slice(0, 3).map((a: any) => (
          <View key={a.id} style={styles.card}>
            <Text style={styles.cardTitle}>{a.title}</Text>
            <Text style={styles.cardBody} numberOfLines={2}>{a.body}</Text>
            <Text style={styles.cardMeta}>{a.author_name}</Text>
          </View>
        ))}

        {/* Placement readiness */}
        <SectionHeader title="Placement readiness" />
        <View style={styles.placementCard}>
          <RingChart pct={72} size={80} color={colors.brand3} label="ready" />
          <View style={{ flex: 1, marginLeft: spacing.lg }}>
            <Text style={styles.placementTitle}>You match {data.drives.length} companies</Text>
            <Text style={styles.placementSub}>Boost your score with a mock interview and updated resume.</Text>
            <Pressable testID="view-drives-button" onPress={() => router.push("/placement")} style={styles.placementBtn}>
              <Text style={styles.placementBtnText}>View drives</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function TeacherHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const c = await api<{ courses: any[] }>("/courses");
        setCourses(c.courses.filter(x => x.teacher_id === user?.user_id));
        const l = await api<{ leaves: any[] }>("/leaves?status=pending");
        setLeaves(l.leaves);
      } catch {}
    })();
  }, [user]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <TopBar subtitle="Your classroom, at a glance." />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.statsRow}>
          <StatCard label="Courses" value={courses.length} sub="Teaching" color={colors.brand} testID="stat-teach-courses" />
          <StatCard label="Pending leaves" value={leaves.length} sub="To review" color={colors.warning} testID="stat-teach-leaves" />
        </View>

        <SectionHeader title="Quick actions" />
        <View style={styles.quickRow}>
          <QuickAction icon="clipboard-plus-outline" label="Enter marks" onPress={() => router.push("/marks")} testID="qa-marks" />
          <QuickAction icon="calendar-check" label="Attendance" onPress={() => router.push("/attendance")} testID="qa-attendance" />
          <QuickAction icon="plus-circle-outline" label="New quiz" onPress={() => router.push("/quiz-builder")} testID="qa-quiz-new" />
          <QuickAction icon="bullhorn-outline" label="Announce" onPress={() => router.push("/announce-new")} testID="qa-announce" />
        </View>

        <SectionHeader title="AI Copilot summary" />
        <View style={styles.aiCopilotCard}>
          <MaterialCommunityIcons name="robot" size={28} color={colors.brand2} />
          <Text style={styles.copilotText}>
            3 students may be at risk this week in {courses[0]?.title || "your course"}. Review their attendance and quiz trends.
          </Text>
        </View>

        <SectionHeader title="Your courses" />
        {courses.map(c => (
          <Pressable key={c.id} onPress={() => router.push(`/course/${c.id}`)} style={styles.card}>
            <Text style={styles.cardTitle}>{c.title}</Text>
            <Text style={styles.cardBody}>{c.enrollment_count} students enrolled</Text>
          </Pressable>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function AdminHome() {
  const router = useRouter();
  const [k, setK] = useState<any>({});
  useEffect(() => { api("/analytics/overview").then(setK).catch(() => {}); }, []);
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <TopBar subtitle="Platform overview." />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.statsRow}>
          <StatCard label="Students" value={k.total_students ?? "—"} color={colors.brand} testID="admin-stat-students" />
          <StatCard label="Teachers" value={k.total_teachers ?? "—"} color={colors.brand2} testID="admin-stat-teachers" />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Courses" value={k.total_courses ?? "—"} color={colors.brand3} testID="admin-stat-courses" />
          <StatCard label="Drives" value={k.total_drives ?? "—"} color={colors.warning} testID="admin-stat-drives" />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Placement rate" value={`${k.placement_rate ?? 0}%`} color={colors.success} testID="admin-stat-placement" />
          <StatCard label="Avg quiz" value={`${k.avg_quiz_score ?? 0}%`} color={colors.info} testID="admin-stat-quiz" />
        </View>

        <SectionHeader title="Quick actions" />
        <View style={styles.quickRow}>
          <QuickAction icon="chart-box-outline" label="Analytics" onPress={() => router.push("/analytics")} testID="qa-analytics" />
          <QuickAction icon="account-multiple-check" label="Users" onPress={() => router.push("/users")} testID="qa-users" />
          <QuickAction icon="briefcase-plus-outline" label="New drive" onPress={() => router.push("/drive-new")} testID="qa-drive" />
          <QuickAction icon="bullhorn-outline" label="Announce" onPress={() => router.push("/announce-new")} testID="qa-announce-admin" />
        </View>

        <SectionHeader title="Pending approvals" />
        <Pressable onPress={() => router.push("/leaves-admin")} style={styles.card} testID="pending-leaves-card">
          <Text style={styles.cardTitle}>Leave requests</Text>
          <Text style={styles.cardBody}>{k.pending_leaves ?? 0} awaiting your decision</Text>
        </Pressable>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, onPress, testID }: any) {
  return (
    <Pressable onPress={onPress} testID={testID} style={styles.quickCard}>
      <View style={styles.quickIcon}>
        <MaterialCommunityIcons name={icon} size={22} color={colors.brand} />
      </View>
      <Text style={styles.quickLabel} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  hero: {
    paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xl,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
    flexDirection: "row", alignItems: "center",
  },
  greet: { color: "#fff", opacity: 0.9, fontSize: 13 },
  name: { color: "#fff", fontSize: 26, fontWeight: "800", marginTop: 2 },
  sub: { color: "#fff", opacity: 0.85, marginTop: 4, fontSize: 12 },
  bell: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  body: { padding: spacing.lg, paddingBottom: 40 },
  aiCard: { marginBottom: spacing.md, borderRadius: radii.lg, overflow: "hidden" },
  aiGradient: {
    padding: spacing.lg, flexDirection: "row", alignItems: "center", gap: spacing.md,
  },
  aiTitle: { color: "#fff", fontWeight: "700", fontSize: 14 },
  aiText: { color: "#fff", opacity: 0.9, fontSize: 12, marginTop: 2 },
  statsRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  quickRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  quickCard: {
    width: "23%", backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: "center",
    aspectRatio: 1,
  },
  quickIcon: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brand + "15",
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  quickLabel: { fontSize: 10, fontWeight: "600", color: colors.onSurface2, textAlign: "center" },
  card: {
    backgroundColor: colors.surface2, padding: spacing.lg, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  cardTitle: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  cardBody: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
  cardMeta: { color: colors.onSurface3, fontSize: 11, marginTop: 4, fontStyle: "italic" },
  aiCopilotCard: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    backgroundColor: colors.brand2 + "12", padding: spacing.lg, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.brand2 + "30",
  },
  copilotText: { flex: 1, color: colors.onSurface2, fontSize: 13, lineHeight: 18 },
  placementCard: {
    flexDirection: "row", alignItems: "center", padding: spacing.lg,
    backgroundColor: colors.surface2, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border,
  },
  placementTitle: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  placementSub: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
  placementBtn: {
    marginTop: spacing.sm, alignSelf: "flex-start",
    backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  placementBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },
});
