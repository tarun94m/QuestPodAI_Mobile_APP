import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { EmptyState } from "@/src/widgets";

export default function Quizzes() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<{ quizzes: any[] }>("/quizzes").then(r => { setQuizzes(r.quizzes); setLoading(false); }).catch(() => setLoading(false)); }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Quizzes</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && quizzes.length === 0 ? <EmptyState title="No quizzes yet" /> : null}
        {quizzes.map(q => (
          <Pressable key={q.id} onPress={() => router.push(`/quiz/${q.id}`)}
                     testID={`quiz-${q.id}`} style={styles.card}>
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="clipboard-list-outline" size={22} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{q.title}</Text>
              <Text style={styles.sub}>{q.course_name} · {q.questions.length} questions</Text>
              {q.attempted && q.score !== undefined ? (
                <Text style={styles.score}>Score: {q.score}/{q.questions.length}</Text>
              ) : null}
            </View>
            <View style={[styles.pill, { backgroundColor: q.attempted ? colors.success + "22" : colors.brand + "22" }]}>
              <Text style={[styles.pillText, { color: q.attempted ? colors.success : colors.brand }]}>
                {q.attempted ? "Done" : "Start"}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 20, fontWeight: "800", color: colors.onSurface },
  body: { padding: spacing.lg, paddingTop: 0 },
  card: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  iconBox: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand + "18", alignItems: "center", justifyContent: "center" },
  title: { fontWeight: "700", color: colors.onSurface, fontSize: 14 },
  sub: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
  score: { color: colors.success, fontSize: 12, marginTop: 4, fontWeight: "600" },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.pill },
  pillText: { fontSize: 11, fontWeight: "700" },
});
