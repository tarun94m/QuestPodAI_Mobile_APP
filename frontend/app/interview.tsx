import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip, RingChart } from "@/src/widgets";

const QUESTION_BANK = {
  Technical: [
    "Explain the difference between a stack and a queue.",
    "What is Big O notation?",
    "How does a hash map handle collisions?",
    "Describe the concept of database normalization.",
    "What are React hooks and why are they useful?",
  ],
  HR: [
    "Tell me about yourself.",
    "What are your strengths and weaknesses?",
    "Where do you see yourself in 5 years?",
    "Why should we hire you?",
    "Describe a time you overcame a challenge.",
  ],
  Aptitude: [
    "If a train travels 300 km in 4 hours, what is its average speed?",
    "What is 15% of 240?",
    "Complete the series: 2, 6, 12, 20, ?",
    "If 3 workers finish a task in 6 days, how many days for 2 workers?",
    "What comes next: A, C, F, J, ?",
  ],
  Domain: [
    "Explain the CAP theorem.",
    "What are microservices, and when to use them?",
    "Describe REST vs GraphQL.",
    "What is CI/CD?",
    "How does OAuth 2.0 work?",
  ],
};

type Type = keyof typeof QUESTION_BANK;

export default function Interview() {
  const router = useRouter();
  const [type, setType] = useState<Type | null>(null);
  const [diff, setDiff] = useState("Medium");
  const [count, setCount] = useState(5);
  const [phase, setPhase] = useState<"setup" | "session" | "result">("setup");
  const [questions, setQuestions] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);

  const start = () => {
    if (!type) return Alert.alert("Pick a type first");
    const pool = QUESTION_BANK[type];
    const picked = [...pool].sort(() => 0.5 - Math.random()).slice(0, count);
    setQuestions(picked);
    setCurrent(0);
    setAnswer("");
    setFeedbacks([]);
    setPhase("session");
  };

  const submitAnswer = async () => {
    if (!answer.trim()) return;
    setBusy(true);
    try {
      const r = await api<{ raw: string }>("/ai/interview-eval", {
        method: "POST",
        body: JSON.stringify({
          question: questions[current], answer, interview_type: type,
          difficulty: diff,
        }),
      });
      let parsed: any = {};
      try {
        const clean = r.raw.replace(/```json|```/g, "").trim();
        parsed = JSON.parse(clean);
      } catch { parsed = { overall: 6, strengths: "Good attempt.", improvements: "Add more detail.", model_answer: "" }; }
      const fb = { question: questions[current], answer, ...parsed };
      const next = [...feedbacks, fb];
      setFeedbacks(next);
      if (current + 1 < questions.length) {
        setCurrent(c => c + 1);
        setAnswer("");
      } else {
        setPhase("result");
      }
    } catch (e: any) { Alert.alert("AI error", e.message); }
    setBusy(false);
  };

  if (phase === "setup") {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.h1}>Mock Interview</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.label}>Interview type</Text>
          <View style={styles.grid}>
            {(Object.keys(QUESTION_BANK) as Type[]).map(t => (
              <Pressable key={t} onPress={() => setType(t)} testID={`iv-type-${t}`}
                         style={[styles.typeCard, type === t && styles.typeCardSel]}>
                <MaterialCommunityIcons
                  name={t === "Technical" ? "console" : t === "HR" ? "account-tie" : t === "Aptitude" ? "calculator" : "compass-outline"}
                  size={24} color={type === t ? colors.brand : colors.onSurface2} />
                <Text style={[styles.typeText, type === t && { color: colors.brand, fontWeight: "800" }]}>{t}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Difficulty</Text>
          <View style={styles.chipRow}>
            {["Easy", "Medium", "Hard"].map(d => (
              <Chip key={d} label={d} active={diff === d} onPress={() => setDiff(d)} testID={`iv-diff-${d}`} />
            ))}
          </View>

          <Text style={styles.label}>Number of questions</Text>
          <View style={styles.chipRow}>
            {[3, 5, 8].map(n => (
              <Chip key={n} label={`${n}`} active={count === n} onPress={() => setCount(n)} testID={`iv-count-${n}`} />
            ))}
          </View>

          <Pressable testID="start-interview-button" onPress={start} style={styles.startBtn}>
            <Text style={styles.startText}>Start interview</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (phase === "session") {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.qHeader}>
            <Text style={styles.qCounter}>Question {current + 1} of {questions.length}</Text>
            <Text style={styles.qMeta}>{type} · {diff}</Text>
          </View>
          <ScrollView contentContainerStyle={styles.qBody}>
            <View style={styles.qCard}>
              <MaterialCommunityIcons name="chat-question" size={28} color={colors.brand2} />
              <Text style={styles.qText}>{questions[current]}</Text>
            </View>
            <Text style={styles.label}>Your answer</Text>
            <TextInput testID="iv-answer-input" value={answer} onChangeText={setAnswer}
                       multiline placeholder="Type your response…" placeholderTextColor={colors.onSurface3}
                       style={styles.answerInput} />
          </ScrollView>
          <View style={styles.bottom}>
            <Pressable testID="iv-submit-answer" onPress={submitAnswer} disabled={busy || !answer.trim()}
                       style={[styles.startBtn, (!answer.trim() || busy) && { opacity: 0.5 }]}>
              {busy ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.startText}>{current + 1 === questions.length ? "Finish" : "Submit & next"}</Text>}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // Result
  const avg = feedbacks.reduce((s, f) => s + (f.overall || 6), 0) / feedbacks.length;
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.h1}>Interview complete</Text>
        <View style={{ alignItems: "center", marginTop: spacing.xl }}>
          <RingChart pct={Math.round(avg * 10)} size={140} color={colors.brand} label="score" />
          <Text style={styles.overallText}>{avg.toFixed(1)} / 10 average</Text>
        </View>
        {feedbacks.map((f, i) => (
          <View key={i} style={styles.fbCard}>
            <Text style={styles.fbQ}>{i + 1}. {f.question}</Text>
            <Text style={styles.fbScore}>Score: {f.overall}/10</Text>
            {f.strengths ? <Text style={styles.fbSection}>Strengths: <Text style={styles.fbText}>{f.strengths}</Text></Text> : null}
            {f.improvements ? <Text style={styles.fbSection}>Improve: <Text style={styles.fbText}>{f.improvements}</Text></Text> : null}
            {f.model_answer ? <Text style={styles.fbSection}>Model: <Text style={styles.fbText}>{f.model_answer}</Text></Text> : null}
          </View>
        ))}
        <Pressable testID="iv-done-button" onPress={() => router.replace("/(tabs)/ai")}
                   style={styles.startBtn}>
          <Text style={styles.startText}>Done</Text>
        </Pressable>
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
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", letterSpacing: 0.5, marginTop: spacing.lg, marginBottom: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  typeCard: {
    width: "48%", padding: spacing.lg, backgroundColor: colors.surface2,
    borderRadius: radii.lg, borderWidth: 2, borderColor: colors.border, alignItems: "center",
  },
  typeCardSel: { borderColor: colors.brand, backgroundColor: colors.brand + "10" },
  typeText: { fontWeight: "600", color: colors.onSurface2, marginTop: spacing.sm },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  startBtn: {
    marginTop: spacing.xxl, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, alignItems: "center",
  },
  startText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  qHeader: { flexDirection: "row", justifyContent: "space-between", padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  qCounter: { fontWeight: "700", color: colors.onSurface },
  qMeta: { color: colors.onSurface3, fontSize: 12 },
  qBody: { padding: spacing.lg },
  qCard: {
    padding: spacing.xl, backgroundColor: colors.brand2 + "10", borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.brand2 + "30", alignItems: "flex-start", gap: spacing.md,
  },
  qText: { fontSize: 17, fontWeight: "600", color: colors.onSurface, lineHeight: 24 },
  answerInput: {
    minHeight: 120, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.md, fontSize: 14, color: colors.onSurface,
    backgroundColor: colors.surface2, textAlignVertical: "top",
  },
  bottom: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  overallText: { fontSize: 15, fontWeight: "700", color: colors.onSurface, marginTop: spacing.md },
  fbCard: {
    marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.surface2,
    borderRadius: radii.md, borderWidth: 1, borderColor: colors.border,
  },
  fbQ: { fontWeight: "700", color: colors.onSurface, fontSize: 14, marginBottom: 6 },
  fbScore: { color: colors.brand, fontWeight: "700", fontSize: 12 },
  fbSection: { color: colors.onSurface2, fontSize: 12, marginTop: 6, fontWeight: "700" },
  fbText: { color: colors.onSurface3, fontWeight: "400" },
});
