import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";

export default function CourseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ course: any }>(`/courses/${id}`).then(r => { setCourse(r.course); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  if (loading) return <SafeAreaView style={{ flex: 1 }}><ActivityIndicator style={{ marginTop: 60 }} color={colors.brand} /></SafeAreaView>;
  if (!course) return null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.hero}>
          <MaterialCommunityIcons name="book-open-page-variant" size={40} color={colors.brand} />
          <Text style={styles.title}>{course.title}</Text>
          <Text style={styles.teacher}>{course.teacher_name}</Text>
          <Text style={styles.desc}>{course.description}</Text>
        </View>

        <Text style={styles.section}>Modules ({course.modules.length})</Text>
        {course.modules.map((m: any, i: number) => (
          <View key={m.id} style={styles.mod}>
            <View style={styles.modNo}><Text style={styles.modNoText}>{i + 1}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.modTitle}>{m.title}</Text>
              <Text style={styles.modMeta}>{m.duration_minutes} min</Text>
            </View>
            <MaterialCommunityIcons name="play-circle-outline" size={24} color={colors.brand} />
          </View>
        ))}

        {course.quizzes.length > 0 && (
          <>
            <Text style={styles.section}>Quizzes</Text>
            {course.quizzes.map((q: any) => (
              <Pressable key={q.id} onPress={() => router.push(`/quiz/${q.id}`)}
                         style={styles.quizCard} testID={`quiz-card-${q.id}`}>
                <MaterialCommunityIcons name="clipboard-list-outline" size={22} color={colors.brand2} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.modTitle}>{q.title}</Text>
                  <Text style={styles.modMeta}>{q.questions.length} questions</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.onSurface3} />
              </Pressable>
            ))}
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { padding: spacing.md },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  body: { padding: spacing.lg, paddingTop: 0 },
  hero: {
    padding: spacing.xl, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: "center", marginBottom: spacing.lg,
  },
  title: { fontSize: 20, fontWeight: "800", color: colors.onSurface, marginTop: spacing.sm, textAlign: "center" },
  teacher: { color: colors.onSurface3, marginTop: 4 },
  desc: { color: colors.onSurface2, marginTop: spacing.md, textAlign: "center", fontSize: 13 },
  section: { fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md, marginTop: spacing.md, fontSize: 15 },
  mod: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  modNo: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: colors.brand + "18",
    alignItems: "center", justifyContent: "center",
  },
  modNoText: { fontWeight: "800", color: colors.brand, fontSize: 12 },
  modTitle: { fontWeight: "700", color: colors.onSurface, fontSize: 14 },
  modMeta: { fontSize: 11, color: colors.onSurface3, marginTop: 2 },
  quizCard: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.brand2 + "10", borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.brand2 + "30", marginBottom: spacing.sm,
  },
});
