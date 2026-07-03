import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip } from "@/src/widgets";

interface Q { question_text: string; options: string[]; correct_option_index: number; explanation: string; }

export default function QuizBuilder() {
  const router = useRouter();
  const [courses, setCourses] = useState<any[]>([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<Q[]>([
    { question_text: "", options: ["", "", "", ""], correct_option_index: 0, explanation: "" },
  ]);
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ courses: any[] }>("/courses").then(r => {
      setCourses(r.courses);
      if (r.courses[0]) setCourseId(r.courses[0].id);
    });
  }, []);

  const genAI = async () => {
    if (!topic.trim()) return Alert.alert("Enter a topic first");
    setBusy(true);
    try {
      const r = await api<{ raw: string }>("/ai/quiz-generate", {
        method: "POST",
        body: JSON.stringify({ topic, difficulty: "Medium", count: 5 }),
      });
      const clean = r.raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setQuestions(parsed.map((q: any) => ({
        question_text: q.question,
        options: q.options,
        correct_option_index: q.correct_index,
        explanation: q.explanation || "",
      })));
    } catch (e: any) { Alert.alert("AI error", "Try again — " + e.message); }
    setBusy(false);
  };

  const save = async () => {
    if (!title || !courseId) return Alert.alert("Missing info");
    setBusy(true);
    try {
      await api("/quizzes", {
        method: "POST",
        body: JSON.stringify({ course_id: courseId, title, questions, time_limit_per_question: 30, due_date: "" }),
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
          <Text style={styles.h1}>New quiz</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.label}>Course</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.md }}>
            {courses.map(c => <Chip key={c.id} label={c.title} active={courseId === c.id} onPress={() => setCourseId(c.id)} />)}
          </ScrollView>
          <Text style={styles.label}>Title</Text>
          <TextInput testID="quiz-title" value={title} onChangeText={setTitle} style={styles.input} placeholder="e.g. Recursion Quiz" placeholderTextColor={colors.onSurface3} />

          <View style={styles.aiBox}>
            <Text style={styles.aiTitle}>AI Question Generator</Text>
            <TextInput testID="quiz-topic" value={topic} onChangeText={setTopic}
                       placeholder="Topic e.g. Binary Trees"
                       placeholderTextColor={colors.onSurface3} style={styles.input} />
            <Pressable testID="quiz-generate-button" onPress={genAI} disabled={busy}
                       style={styles.genBtn}>
              {busy ? <ActivityIndicator color="#fff" /> :
                <><MaterialCommunityIcons name="creation" size={16} color="#fff" />
                  <Text style={styles.genBtnText}>Generate 5 questions</Text></>}
            </Pressable>
          </View>

          {questions.map((q, i) => (
            <View key={i} style={styles.qCard}>
              <Text style={styles.qNum}>Question {i + 1}</Text>
              <TextInput value={q.question_text}
                         onChangeText={v => setQuestions(qs => qs.map((x, j) => j === i ? { ...x, question_text: v } : x))}
                         style={styles.input} placeholder="Question text"
                         placeholderTextColor={colors.onSurface3} multiline />
              {q.options.map((opt, oi) => (
                <View key={oi} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
                  <Pressable onPress={() => setQuestions(qs => qs.map((x, j) => j === i ? { ...x, correct_option_index: oi } : x))}
                             style={[styles.radio, q.correct_option_index === oi && styles.radioSel]}>
                    {q.correct_option_index === oi && <View style={styles.radioDot} />}
                  </Pressable>
                  <TextInput value={opt} onChangeText={v => setQuestions(qs => qs.map((x, j) => j === i ? { ...x, options: x.options.map((o, k) => k === oi ? v : o) } : x))}
                             placeholder={`Option ${oi + 1}`} placeholderTextColor={colors.onSurface3}
                             style={[styles.input, { flex: 1 }]} />
                </View>
              ))}
            </View>
          ))}

          <Pressable testID="quiz-add-question" onPress={() => setQuestions(qs => [...qs, { question_text: "", options: ["", "", "", ""], correct_option_index: 0, explanation: "" }])}
                     style={styles.addBtn}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.brand} />
            <Text style={styles.addText}>Add question</Text>
          </Pressable>

          <Pressable testID="quiz-save-button" onPress={save} disabled={busy}
                     style={styles.saveBtn}>
            <Text style={styles.saveText}>{busy ? "Saving…" : "Publish quiz"}</Text>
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
    padding: spacing.sm, backgroundColor: colors.surface2, fontSize: 13, color: colors.onSurface,
  },
  aiBox: {
    marginTop: spacing.lg, padding: spacing.md, backgroundColor: colors.brand2 + "10",
    borderRadius: radii.md, borderWidth: 1, borderColor: colors.brand2 + "40",
  },
  aiTitle: { color: colors.brand2, fontWeight: "800", marginBottom: 6, fontSize: 13 },
  genBtn: { marginTop: spacing.sm, backgroundColor: colors.brand2, paddingVertical: 10, borderRadius: radii.pill, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 },
  genBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  qCard: {
    marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.surface2,
    borderRadius: radii.md, borderWidth: 1, borderColor: colors.border,
  },
  qNum: { fontWeight: "800", color: colors.brand, marginBottom: 6, fontSize: 13 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
  radioSel: { borderColor: colors.success },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success },
  addBtn: {
    marginTop: spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, padding: spacing.md, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.brand,
  },
  addText: { color: colors.brand, fontWeight: "700" },
  saveBtn: { marginTop: spacing.xl, backgroundColor: colors.brand, borderRadius: radii.pill, paddingVertical: 14, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});
