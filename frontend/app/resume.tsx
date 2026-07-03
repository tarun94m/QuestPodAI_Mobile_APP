import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { RingChart } from "@/src/widgets";
import { exportPdf, resumeHtml } from "@/src/pdf";
import { useAuth } from "@/src/auth";

export default function Resume() {
  const router = useRouter();
  const { user } = useAuth();
  const [resume, setResume] = useState(
    "Rahul Verma\nB.Tech Computer Science, Sem 5\n\nSkills: Java, Python, React, MongoDB\n\nProjects:\n- E-commerce API with FastAPI\n- Task manager mobile app in React Native\n\nExperience:\n- Summer intern at TCS, 2024\n"
  );
  const [role, setRole] = useState("Software Engineer");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);

  const analyze = async () => {
    setBusy(true);
    try {
      const r = await api<{ raw: string }>("/ai/resume-analyze", {
        method: "POST",
        body: JSON.stringify({ resume_text: resume, target_role: role }),
      });
      try {
        const clean = r.raw.replace(/```json|```/g, "").trim();
        setResult(JSON.parse(clean));
      } catch { setResult({ ats_score: 65, present_skills: [], missing_skills: [], suggestions: [], top_improvement: r.raw.slice(0, 200) }); }
    } catch (e: any) { Alert.alert("AI error", e.message); }
    setBusy(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.h1}>Resume Builder</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.label}>Target role</Text>
          <TextInput testID="resume-target-role" value={role} onChangeText={setRole}
                     style={styles.input} placeholder="e.g. Frontend Developer"
                     placeholderTextColor={colors.onSurface3} />
          <Text style={styles.label}>Your resume content</Text>
          <TextInput testID="resume-text-input" value={resume} onChangeText={setResume}
                     multiline placeholder="Paste or type your resume…"
                     placeholderTextColor={colors.onSurface3} style={[styles.input, { minHeight: 200, textAlignVertical: "top" }]} />
          <Pressable testID="resume-analyze-button" onPress={analyze} disabled={busy}
                     style={styles.analyzeBtn}>
            {busy ? <ActivityIndicator color="#fff" /> :
              <><MaterialCommunityIcons name="creation" size={18} color="#fff" />
                <Text style={styles.analyzeText}>Analyse with AI</Text></>}
          </Pressable>

          <Pressable testID="resume-download-pdf"
                     onPress={() => exportPdf(resumeHtml(user, resume, role, result || {}), "questpodai-resume")}
                     style={styles.pdfBtn}>
            <MaterialCommunityIcons name="download" size={18} color={colors.brand} />
            <Text style={styles.pdfText}>Download resume PDF</Text>
          </Pressable>

          {result && (
            <View style={styles.resultBox}>
              <View style={{ alignItems: "center", marginBottom: spacing.md }}>
                <RingChart pct={result.ats_score || 0} size={110} color={colors.brand} label="ATS" />
              </View>
              {result.top_improvement ? (
                <View style={styles.tip}>
                  <MaterialCommunityIcons name="lightbulb-outline" size={18} color={colors.warning} />
                  <Text style={styles.tipText}>{result.top_improvement}</Text>
                </View>
              ) : null}
              {result.present_skills?.length ? (
                <>
                  <Text style={styles.section}>Skills you have</Text>
                  <View style={styles.skillRow}>
                    {result.present_skills.map((s: string) => (
                      <View key={s} style={[styles.skill, { backgroundColor: colors.success + "22" }]}>
                        <Text style={[styles.skillText, { color: colors.success }]}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}
              {result.missing_skills?.length ? (
                <>
                  <Text style={styles.section}>Skills to add</Text>
                  <View style={styles.skillRow}>
                    {result.missing_skills.map((s: string) => (
                      <View key={s} style={[styles.skill, { backgroundColor: colors.warning + "22" }]}>
                        <Text style={[styles.skillText, { color: colors.warning }]}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}
              {result.suggestions?.length ? (
                <>
                  <Text style={styles.section}>Suggestions</Text>
                  {result.suggestions.map((s: string, i: number) => (
                    <Text key={i} style={styles.sugg}>• {s}</Text>
                  ))}
                </>
              ) : null}
            </View>
          )}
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
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, marginTop: spacing.md },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.md, fontSize: 14, color: colors.onSurface,
    backgroundColor: colors.surface2,
  },
  analyzeBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8,
  },
  analyzeText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  pdfBtn: {
    marginTop: spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 12, borderRadius: radii.pill,
    borderWidth: 1, borderColor: colors.brand,
  },
  pdfText: { color: colors.brand, fontWeight: "700" },
  resultBox: {
    marginTop: spacing.xl, padding: spacing.lg, backgroundColor: colors.surface2,
    borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border,
  },
  tip: {
    flexDirection: "row", gap: 6, padding: spacing.md, backgroundColor: colors.warning + "18",
    borderRadius: radii.md, alignItems: "flex-start",
  },
  tipText: { flex: 1, color: colors.onSurface2, fontSize: 13 },
  section: { fontWeight: "700", color: colors.onSurface, marginTop: spacing.md, marginBottom: spacing.sm },
  skillRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  skill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  skillText: { fontSize: 12, fontWeight: "700" },
  sugg: { color: colors.onSurface2, fontSize: 13, marginTop: 4 },
});
