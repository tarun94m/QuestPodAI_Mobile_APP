import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip } from "@/src/widgets";

const TYPES = ["Unit Test", "Midterm", "Final", "Assignment", "Practical"];

export default function ExamNew() {
  const router = useRouter();
  const [courses, setCourses] = useState<any[]>([]);
  const [courseId, setCourseId] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState("Unit Test");
  const [maxMarks, setMaxMarks] = useState("100");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ courses: any[] }>("/courses").then(r => {
      setCourses(r.courses);
      if (r.courses[0]) setCourseId(r.courses[0].id);
    });
  }, []);

  const save = async () => {
    if (!name || !courseId) return Alert.alert("Missing info");
    setBusy(true);
    try {
      await api("/exams", {
        method: "POST",
        body: JSON.stringify({
          course_id: courseId, name, exam_type: type,
          max_marks: parseInt(maxMarks || "100"), exam_date: date,
        }),
      });
      router.back();
    } catch (e: any) { Alert.alert("Error", e.message); }
    setBusy(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="close" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.h1}>New exam</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.label}>Course</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.md }}>
            {courses.map(c => <Chip key={c.id} label={c.title} active={courseId === c.id} onPress={() => setCourseId(c.id)} testID={`exam-course-${c.id}`} />)}
          </ScrollView>
          <Text style={styles.label}>Name</Text>
          <TextInput testID="exam-name" value={name} onChangeText={setName} style={styles.input} placeholder="e.g. Midterm Exam" placeholderTextColor={colors.onSurface3} />
          <Text style={styles.label}>Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.md }}>
            {TYPES.map(t => <Chip key={t} label={t} active={type === t} onPress={() => setType(t)} testID={`exam-type-${t}`} />)}
          </ScrollView>
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Max marks</Text>
              <TextInput testID="exam-max" value={maxMarks} onChangeText={setMaxMarks} keyboardType="numeric" style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Date</Text>
              <TextInput testID="exam-date" value={date} onChangeText={setDate} style={styles.input} />
            </View>
          </View>
          <Pressable testID="exam-save-button" onPress={save} disabled={busy} style={styles.saveBtn}>
            <Text style={styles.saveText}>{busy ? "Creating…" : "Create exam"}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 22, fontWeight: "800", color: colors.onSurface },
  body: { padding: spacing.lg },
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", marginBottom: 6, marginTop: spacing.md },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.md, backgroundColor: colors.surface2, fontSize: 14, color: colors.onSurface,
  },
  saveBtn: { marginTop: spacing.xl, backgroundColor: colors.brand, borderRadius: radii.pill, paddingVertical: 14, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});
