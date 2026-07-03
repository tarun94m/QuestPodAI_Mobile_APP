import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/auth";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip, EmptyState } from "@/src/widgets";

export default function Courses() {
  const router = useRouter();
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"enrolled" | "available">("enrolled");
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ courses: any[] }>("/courses");
      setCourses(r.courses);
    } catch (e: any) { Alert.alert("Error", e.message); }
    setLoading(false);
    setRefresh(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = user!.role === "student"
    ? courses.filter(c => tab === "enrolled" ? c.enrolled : !c.enrolled)
    : courses.filter(c => c.teacher_id === user!.user_id);

  const enroll = async (id: string) => {
    try {
      await api(`/courses/${id}/enroll`, { method: "POST" });
      load();
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Courses</Text>
        <Text style={styles.h2}>{user?.role === "student" ? "Your learning journey" : "Manage your courses"}</Text>
      </View>

      {user!.role === "student" && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipsRow}>
          <Chip label="Enrolled" active={tab === "enrolled"} onPress={() => setTab("enrolled")} testID="tab-enrolled" />
          <Chip label="Available" active={tab === "available"} onPress={() => setTab("available")} testID="tab-available" />
        </ScrollView>
      )}

      <ScrollView contentContainerStyle={styles.body}
                  refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && shown.length === 0 ? (
          <EmptyState title="No courses yet" subtitle={tab === "enrolled" ? "Explore available courses to get started." : "Check back later."} />
        ) : null}

        {shown.map(c => (
          <Pressable key={c.id} testID={`course-${c.id}`}
                     onPress={() => router.push(`/course/${c.id}`)} style={styles.card}>
            <View style={styles.thumb}>
              <MaterialCommunityIcons name="book-open-page-variant" size={30} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{c.title}</Text>
              <Text style={styles.cardSub}>{c.teacher_name}</Text>
              <View style={styles.progressWrap}>
                <View style={[styles.progressBar, { width: `${c.progress || 0}%` }]} />
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
                <Text style={styles.meta}>{c.enrollment_count} students</Text>
                {c.enrolled ? <Text style={styles.metaOk}>{c.progress || 0}% done</Text> : null}
              </View>
            </View>
            {user?.role === "student" && !c.enrolled ? (
              <Pressable onPress={() => enroll(c.id)} testID={`enroll-${c.id}`} style={styles.enrollBtn}>
                <Text style={styles.enrollText}>Enroll</Text>
              </Pressable>
            ) : null}
          </Pressable>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { padding: spacing.lg, paddingBottom: spacing.md },
  h1: { fontSize: 26, fontWeight: "800", color: colors.onSurface },
  h2: { color: colors.onSurface3, fontSize: 13, marginTop: 2 },
  chipsRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md },
  body: { padding: spacing.lg, paddingTop: 0 },
  card: {
    flexDirection: "row", padding: spacing.md, backgroundColor: colors.surface2,
    borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
    alignItems: "center", gap: spacing.md,
  },
  thumb: {
    width: 60, height: 60, borderRadius: radii.md, backgroundColor: colors.brand + "18",
    alignItems: "center", justifyContent: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  cardSub: { fontSize: 12, color: colors.onSurface3, marginTop: 2 },
  progressWrap: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  progressBar: { height: 6, backgroundColor: colors.brand, borderRadius: 3 },
  meta: { fontSize: 11, color: colors.onSurface3 },
  metaOk: { fontSize: 11, color: colors.brand, fontWeight: "600" },
  enrollBtn: {
    backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  enrollText: { color: "#fff", fontWeight: "700", fontSize: 12 },
});
