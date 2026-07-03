import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip, RingChart } from "@/src/widgets";

const CATEGORIES = ["Quantitative", "Logical Reasoning", "Verbal Ability", "Data Interpretation"];

export default function Aptitude() {
  const router = useRouter();
  const [cat, setCat] = useState("Quantitative");
  const [busy, setBusy] = useState(false);
  const [qs, setQs] = useState<any[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const generate = async () => {
    setBusy(true);
    try {
      const r = await api<{ raw: string }>("/ai/quiz-generate", {
        method: "POST",
        body: JSON.stringify({ topic: cat, difficulty: "Medium", count: 5 }),
      });
      const clean = r.raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setQs(parsed);
      setCurrent(0);
      setScore(0);
      setSelected(null);
      setDone(false);
    } catch (e: any) { Alert.alert("AI error", "Try again — " + e.message); }
    setBusy(false);
  };

  const submit = () => {
    if (selected === null) return;
    const isCorrect = selected === qs[current].correct_index;
    if (isCorrect) setScore(s => s + 1);
    if (current + 1 < qs.length) {
      setCurrent(c => c + 1);
      setSelected(null);
    } else {
      setDone(true);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Aptitude Practice</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {qs.length === 0 && !done && (
          <>
            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.md }}>
              {CATEGORIES.map(c => (
                <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} testID={`cat-${c}`} />
              ))}
            </ScrollView>
            <Pressable testID="apt-generate-button" onPress={generate} disabled={busy} style={styles.startBtn}>
              {busy ? <ActivityIndicator color="#fff" /> :
                <><MaterialCommunityIcons name="creation" size={18} color="#fff" />
                  <Text style={styles.startText}>Generate AI questions</Text></>}
            </Pressable>
          </>
        )}

        {qs.length > 0 && !done && (
          <>
            <Text style={styles.counter}>Question {current + 1} of {qs.length}</Text>
            <View style={styles.qCard}>
              <Text style={styles.qText}>{qs[current].question}</Text>
              {qs[current].options.map((opt: string, i: number) => (
                <Pressable key={i} testID={`apt-opt-${i}`} onPress={() => setSelected(i)}
                           style={[styles.opt, selected === i && styles.optSel]}>
                  <View style={[styles.radio, selected === i && styles.radioSel]}>
                    {selected === i && <View style={styles.radioDot} />}
                  </View>
                  <Text style={styles.optText}>{opt}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable testID="apt-submit-button" onPress={submit} disabled={selected === null}
                       style={[styles.startBtn, selected === null && { opacity: 0.4 }]}>
              <Text style={styles.startText}>{current + 1 === qs.length ? "Finish" : "Next"}</Text>
            </Pressable>
          </>
        )}

        {done && (
          <View style={{ alignItems: "center", paddingVertical: spacing.xxl }}>
            <RingChart pct={Math.round((score / qs.length) * 100)} size={160} color={colors.brand} />
            <Text style={styles.resultText}>{score} / {qs.length} correct</Text>
            <Pressable testID="apt-retry-button" onPress={() => { setQs([]); setDone(false); }} style={[styles.startBtn, { marginTop: spacing.xl }]}>
              <Text style={styles.startText}>Try another set</Text>
            </Pressable>
          </View>
        )}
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
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", marginBottom: spacing.sm },
  startBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8,
  },
  startText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  counter: { fontWeight: "700", color: colors.onSurface2, marginBottom: spacing.md },
  qCard: {
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  qText: { fontSize: 16, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.lg, lineHeight: 22 },
  opt: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, marginBottom: spacing.sm,
  },
  optSel: { borderColor: colors.brand, backgroundColor: colors.brand + "10" },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
  radioSel: { borderColor: colors.brand },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
  optText: { flex: 1, color: colors.onSurface, fontSize: 14 },
  resultText: { marginTop: spacing.lg, fontSize: 17, fontWeight: "700", color: colors.onSurface },
});
