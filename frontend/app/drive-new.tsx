import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";

export default function DriveNew() {
  const router = useRouter();
  const [f, setF] = useState({
    company: "", role: "", jd: "", ctc: "", location: "", deadline: "",
    departments: "Computer Science", rounds: "Aptitude, Technical, HR",
  });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!f.company || !f.role) return Alert.alert("Missing", "Company and role required.");
    setBusy(true);
    try {
      await api("/drives", {
        method: "POST",
        body: JSON.stringify({
          company: f.company, role: f.role, jd: f.jd, ctc: f.ctc,
          location: f.location, deadline: f.deadline,
          eligibility: { departments: f.departments.split(",").map(x => x.trim()) },
          rounds: f.rounds.split(",").map(x => x.trim()),
        }),
      });
      router.back();
    } catch (e: any) { Alert.alert("Error", e.message); }
    setBusy(false);
  };

  const F = (k: keyof typeof f, label: string, placeholder: string, multi = false) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput testID={`drive-${k}`} value={f[k]} onChangeText={v => setF(s => ({ ...s, [k]: v }))}
                 placeholder={placeholder} placeholderTextColor={colors.onSurface3}
                 multiline={multi} style={[styles.input, multi && { minHeight: 80, textAlignVertical: "top" }]} />
    </>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="close" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.h1}>New placement drive</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          {F("company", "Company name", "e.g. Google")}
          {F("role", "Role", "e.g. Software Engineer")}
          {F("jd", "Job description", "Describe the role…", true)}
          {F("ctc", "CTC", "e.g. 12 LPA")}
          {F("location", "Location", "e.g. Bangalore")}
          {F("deadline", "Deadline (YYYY-MM-DD)", "2025-08-01")}
          {F("departments", "Eligible departments (comma-separated)", "Computer Science, IT")}
          {F("rounds", "Rounds (comma-separated)", "Aptitude, Technical, HR")}

          <Pressable testID="drive-save-button" onPress={save} disabled={busy} style={styles.saveBtn}>
            <Text style={styles.saveText}>{busy ? "Publishing…" : "Publish drive"}</Text>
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
  h1: { fontSize: 20, fontWeight: "800", color: colors.onSurface },
  body: { padding: spacing.lg },
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", marginBottom: 6, marginTop: spacing.md },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.md, backgroundColor: colors.surface2, fontSize: 14, color: colors.onSurface,
  },
  saveBtn: { marginTop: spacing.xl, backgroundColor: colors.brand, borderRadius: radii.pill, paddingVertical: 14, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});
