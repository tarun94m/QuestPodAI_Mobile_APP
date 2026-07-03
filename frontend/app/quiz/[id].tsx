import React, { useEffect, useState, useRef, useCallback } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Alert, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { RingChart } from "@/src/widgets";

export default function QuizAttempt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [quiz, setQuiz] = useState<any>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [result, setResult] = useState<any>(null);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    api<{ quiz: any }>(`/quizzes/${id}`).then(r => {
      setQuiz(r.quiz);
      setAnswers(new Array(r.quiz.questions.length).fill(-1));
      setTimeLeft(r.quiz.time_limit_per_question);
    }).catch(() => {});
  }, [id]);

  const advance = useCallback(() => {
    const nextAnswers = [...answers];
    nextAnswers[current] = selected ?? -1;
    setAnswers(nextAnswers);
    setSelected(null);
    if (current + 1 < (quiz?.questions?.length || 0)) {
      setCurrent(c => c + 1);
      setTimeLeft(quiz.time_limit_per_question);
    } else {
      submit(nextAnswers);
    }
  }, [answers, current, quiz, selected]);

  useEffect(() => {
    if (!quiz || result) return;
    if (timeLeft <= 0) { advance(); return; }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, quiz, result, advance]);

  const submit = async (final: number[]) => {
    try {
      const r = await api<{ attempt: any }>("/quiz-attempts", {
        method: "POST",
        body: JSON.stringify({
          quiz_id: id,
          selected_answers: final,
          time_taken: Math.round((Date.now() - startedAt.current) / 1000),
        }),
      });
      setResult(r.attempt);
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  if (!quiz) return <SafeAreaView style={styles.safe}><ActivityIndicator color={colors.brand} style={{ marginTop: 40 }} /></SafeAreaView>;

  if (result) {
    const pct = Math.round((result.score / result.total_questions) * 100);
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.resultBody}>
          <Text style={styles.resultTitle}>Quiz complete!</Text>
          <View style={{ alignItems: "center", marginVertical: spacing.xl }}>
            <RingChart pct={pct} size={160} color={pct >= 60 ? colors.success : colors.warning} />
            <Text style={styles.scoreLabel}>{result.score} / {result.total_questions} correct</Text>
          </View>
          <Text style={styles.reviewHead}>Review your answers</Text>
          {result.review.map((r: any, i: number) => (
            <View key={i} style={styles.reviewCard}>
              <Text style={styles.qText}>{i + 1}. {r.question_text}</Text>
              <Text style={[styles.aText, { color: r.is_correct ? colors.success : colors.error }]}>
                Your answer: {r.selected_option_index >= 0 ? r.options[r.selected_option_index] : "Skipped"}
              </Text>
              {!r.is_correct && (
                <Text style={[styles.aText, { color: colors.success }]}>
                  Correct: {r.options[r.correct_option_index]}
                </Text>
              )}
              {r.explanation ? <Text style={styles.exp}>{r.explanation}</Text> : null}
            </View>
          ))}
          <Pressable testID="quiz-done-button" onPress={() => router.replace("/(tabs)")}
                     style={styles.doneBtn}>
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const q = quiz.questions[current];
  const total = quiz.questions.length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.qHeader}>
        <Text style={styles.qCounter}>Question {current + 1} of {total}</Text>
        <View style={[styles.timer, { backgroundColor: timeLeft <= 5 ? colors.error : timeLeft <= 10 ? colors.warning : colors.brand }]}>
          <Text style={styles.timerText}>{timeLeft}s</Text>
        </View>
      </View>
      <View style={styles.progress}>
        <View style={[styles.progressFill, { width: `${((current + 1) / total) * 100}%` }]} />
      </View>

      <ScrollView contentContainerStyle={styles.qBody}>
        <Text style={styles.qText2}>{q.question_text}</Text>
        {q.options.map((opt: string, i: number) => (
          <Pressable key={i} testID={`option-${i}`}
                     onPress={() => setSelected(i)}
                     style={[styles.option, selected === i && styles.optionSel]}>
            <View style={[styles.radio, selected === i && styles.radioSel]}>
              {selected === i && <View style={styles.radioDot} />}
            </View>
            <Text style={[styles.optionText, selected === i && { color: colors.brand, fontWeight: "700" }]}>{opt}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <Pressable testID="next-question-button"
                   disabled={selected === null}
                   onPress={advance}
                   style={[styles.next, selected === null && { opacity: 0.4 }]}>
          <Text style={styles.nextText}>{current + 1 === total ? "Finish" : "Next"}</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color="#fff" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  qHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.lg },
  qCounter: { fontWeight: "700", color: colors.onSurface },
  timer: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radii.pill },
  timerText: { color: "#fff", fontWeight: "800" },
  progress: { height: 4, backgroundColor: colors.border, marginHorizontal: spacing.lg, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: 4, backgroundColor: colors.brand },
  qBody: { padding: spacing.lg },
  qText2: { fontSize: 20, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.xl, lineHeight: 28 },
  option: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  optionSel: { borderColor: colors.brand, backgroundColor: colors.brand + "10" },
  radio: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong,
    alignItems: "center", justifyContent: "center",
  },
  radioSel: { borderColor: colors.brand },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
  optionText: { flex: 1, color: colors.onSurface, fontSize: 15 },
  bottom: { padding: spacing.lg },
  next: {
    backgroundColor: colors.brand, borderRadius: radii.pill, paddingVertical: 14,
    alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6,
  },
  nextText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  resultBody: { padding: spacing.lg },
  resultTitle: { fontSize: 22, fontWeight: "800", color: colors.onSurface, textAlign: "center", marginTop: spacing.lg },
  scoreLabel: { marginTop: spacing.md, fontSize: 15, fontWeight: "700", color: colors.onSurface },
  reviewHead: { fontSize: 16, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md },
  reviewCard: {
    padding: spacing.md, backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  qText: { fontWeight: "700", color: colors.onSurface, fontSize: 14 },
  aText: { fontSize: 13, marginTop: 4 },
  exp: { color: colors.onSurface3, fontSize: 12, marginTop: 6, fontStyle: "italic" },
  doneBtn: {
    marginTop: spacing.xl, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, alignItems: "center",
  },
  doneText: { color: "#fff", fontWeight: "700" },
});
