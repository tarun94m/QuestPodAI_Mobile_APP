import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";

export default function MarksEntry() {
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const router = useRouter();
  const [exam, setExam] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [marks, setMarks] = useState<Record<string, { m: string; abs: boolean }>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const exams = await api<{ exams: any[] }>(`/exams`);
      const e = exams.exams.find(x => x.id === examId);
      setExam(e);
      const u = await api<{ users: any[] }>("/users?role=student");
      setStudents(u.users);
      const existing = await api<{ marks: any[] }>(`/marks/exam/${examId}`);
      const map: Record<string, { m: string; abs: boolean }> = {};
      u.users.forEach(s => {
        const m = existing.marks.find(x => x.student_id === s.user_id);
        map[s.user_id] = { m: m ? String(m.marks_obtained) : "", abs: m?.is_absent || false };
      });
      setMarks(map);
    })().catch(() => {});
  }, [examId]);

  const save = async () => {
    setBusy(true);
    try {
      const entries = students.map(s => ({
        student_id: s.user_id,
        marks_obtained: parseFloat(marks[s.user_id]?.m || "0") || 0,
        is_absent: marks[s.user_id]?.abs || false,
        remarks: "",
      }));
      await api("/marks/bulk", { method: "POST", body: JSON.stringify({ exam_id: examId, entries }) });
      Alert.alert("Saved", "Marks saved successfully.");
      router.back();
    } catch (e: any) { Alert.alert("Error", e.message); }
    setBusy(false);
  };

  if (!exam) return <SafeAreaView style={styles.safe}><ActivityIndicator style={{ marginTop: 40 }} color={colors.brand} /></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View>
          <Text style={styles.h1}>{exam.name}</Text>
          <Text style={styles.h2}>{exam.course_name} · max {exam.max_marks}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {students.map(s => (
          <View key={s.user_id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{s.name}</Text>
              <Text style={styles.id}>{s.student_id}</Text>
            </View>
            <TextInput
              testID={`marks-${s.user_id}`}
              value={marks[s.user_id]?.m || ""}
              onChangeText={v => setMarks(m => ({ ...m, [s.user_id]: { ...(m[s.user_id] || { abs: false, m: "" }), m: v } }))}
              editable={!marks[s.user_id]?.abs}
              keyboardType="numeric" placeholder={`/${exam.max_marks}`}
              placeholderTextColor={colors.onSurface3}
              style={styles.marksInput}
            />
            <Pressable testID={`absent-${s.user_id}`}
                       onPress={() => setMarks(m => ({ ...m, [s.user_id]: { ...(m[s.user_id] || { m: "" }), abs: !m[s.user_id]?.abs } }))}
                       style={[styles.absBtn, marks[s.user_id]?.abs && { backgroundColor: colors.error, borderColor: colors.error }]}>
              <Text style={[styles.absText, marks[s.user_id]?.abs && { color: "#fff" }]}>AB</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
      <View style={styles.bottom}>
        <Pressable testID="save-marks-button" onPress={save} disabled={busy} style={styles.saveBtn}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Save all</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 18, fontWeight: "800", color: colors.onSurface },
  h2: { color: colors.onSurface3, fontSize: 12 },
  body: { padding: spacing.lg },
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  name: { fontWeight: "700", color: colors.onSurface },
  id: { fontSize: 11, color: colors.onSurface3 },
  marksInput: {
    width: 70, borderWidth: 1, borderColor: colors.border, borderRadius: radii.sm,
    padding: 8, textAlign: "center", color: colors.onSurface, fontSize: 14,
  },
  absBtn: {
    width: 40, height: 32, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.surface2,
  },
  absText: { fontSize: 11, fontWeight: "800", color: colors.onSurface3 },
  bottom: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  saveBtn: {
    backgroundColor: colors.brand, borderRadius: radii.pill, paddingVertical: 14, alignItems: "center",
  },
  saveText: { color: "#fff", fontWeight: "700" },
});
