import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { EmptyState } from "@/src/widgets";

export default function TeacherMarks() {
  const router = useRouter();
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const r = await api<{ exams: any[] }>("/exams");
      setExams(r.exams);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Marks</Text>
        <Text style={styles.h2}>Enter and manage exam scores</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && exams.length === 0 ? <EmptyState title="No exams yet" subtitle="Create one to get started." /> : null}
        {exams.map(e => (
          <Pressable key={e.id} onPress={() => router.push(`/marks-entry/${e.id}`)}
                     testID={`exam-${e.id}`} style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{e.name}</Text>
              <Text style={styles.sub}>{e.course_name} · {e.exam_type}</Text>
              <Text style={styles.meta}>{e.exam_date} · max {e.max_marks} · {e.marks_count} students marked</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.onSurface3} />
          </Pressable>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
      <Pressable style={styles.fab} onPress={() => router.push("/exam-new")} testID="new-exam-fab">
        <MaterialCommunityIcons name="plus" size={26} color="#fff" />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: 26, fontWeight: "800", color: colors.onSurface },
  h2: { color: colors.onSurface3, fontSize: 13 },
  body: { padding: spacing.lg, paddingTop: 0 },
  card: {
    flexDirection: "row", alignItems: "center",
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  title: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  sub: { fontSize: 12, color: colors.onSurface3, marginTop: 2 },
  meta: { fontSize: 11, color: colors.onSurface3, marginTop: 4 },
  fab: {
    position: "absolute", right: spacing.lg, bottom: 90,
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brand,
    alignItems: "center", justifyContent: "center",
    elevation: 4,
  },
});
