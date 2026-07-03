import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing } from "@/src/theme";
import { EmptyState } from "@/src/widgets";

const STAGES = [
  { key: "applied", label: "Applied", icon: "file-document-outline", color: colors.info },
  { key: "shortlisted", label: "Shortlisted", icon: "check-decagram-outline", color: colors.brand },
  { key: "offer_sent", label: "Offer Sent", icon: "email-fast-outline", color: colors.warning },
  { key: "fee_paid", label: "Fee Paid", icon: "cash-check", color: colors.brand2 },
  { key: "enrolled", label: "Enrolled", icon: "school", color: colors.success },
];

export default function Admissions() {
  const router = useRouter();
  const { user } = useAuth();
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [programme, setProgramme] = useState("");
  const [college, setCollege] = useState(user?.college || "QuestPod Institute");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ admissions: any[] }>("/admissions/mine");
      setAdmissions(r.admissions);
    } catch (e: any) { console.log(e); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const apply = async () => {
    if (!programme.trim() || !college.trim()) {
      return Alert.alert("Missing", "Programme and college are required.");
    }
    setBusy(true);
    try {
      await api("/admissions/apply", {
        method: "POST",
        body: JSON.stringify({ programme, college }),
      });
      setProgramme("");
      setShowForm(false);
      load();
      Alert.alert("Application submitted", "Your admission is under review.");
    } catch (e: any) { Alert.alert("Error", e.message); }
    setBusy(false);
  };

  const payFee = async (adm: any) => {
    try {
      await api("/admissions/pay-fee", {
        method: "POST",
        body: JSON.stringify({ admission_id: adm.id, method: "upi" }),
      });
      Alert.alert("Fee paid", `Receipt saved. Your admission is now confirmed.`);
      load();
    } catch (e: any) { Alert.alert("Payment error", e.message); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.h1}>Admissions</Text>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.hero}>
            <MaterialCommunityIcons name="school-outline" size={30} color="#fff" />
            <Text style={styles.heroTitle}>Universal Admission Profile</Text>
            <Text style={styles.heroSub}>Apply once, reuse across colleges. Track every stage and pay fees securely.</Text>
          </LinearGradient>

          {!showForm && (
            <Pressable testID="admission-apply-button" onPress={() => setShowForm(true)}
                       style={styles.applyBtn}>
              <MaterialCommunityIcons name="plus-circle" size={20} color="#fff" />
              <Text style={styles.applyText}>Apply to a new programme</Text>
            </Pressable>
          )}

          {showForm && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>New application</Text>
              <Text style={styles.label}>Programme</Text>
              <TextInput testID="adm-programme" value={programme} onChangeText={setProgramme}
                         placeholder="e.g. M.Tech Data Science"
                         placeholderTextColor={colors.onSurface3} style={styles.input} />
              <Text style={styles.label}>College</Text>
              <TextInput testID="adm-college" value={college} onChangeText={setCollege}
                         placeholder="e.g. QuestPod Institute of Technology"
                         placeholderTextColor={colors.onSurface3} style={styles.input} />
              <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
                <Pressable testID="adm-cancel" onPress={() => setShowForm(false)}
                           style={[styles.formBtn, { backgroundColor: colors.surface3 }]}>
                  <Text style={[styles.formBtnText, { color: colors.onSurface2 }]}>Cancel</Text>
                </Pressable>
                <Pressable testID="adm-submit-button" onPress={apply} disabled={busy}
                           style={[styles.formBtn, { backgroundColor: colors.brand }]}>
                  {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.formBtnText}>Submit</Text>}
                </Pressable>
              </View>
            </View>
          )}

          <Text style={styles.section}>Your applications</Text>
          {loading ? <ActivityIndicator color={colors.brand} /> : null}
          {!loading && admissions.length === 0 ? (
            <EmptyState title="No applications yet" subtitle="Tap the button above to apply." />
          ) : null}

          {admissions.map(a => (
            <View key={a.id} style={styles.admCard} testID={`adm-${a.id}`}>
              <Text style={styles.admProg}>{a.programme}</Text>
              <Text style={styles.admCol}>{a.college}</Text>

              {/* Stepper */}
              <View style={styles.stepper}>
                {STAGES.map((s, i) => {
                  const doneIdx = STAGES.findIndex(x => x.key === a.stage);
                  const isDone = i <= doneIdx;
                  const isCurrent = i === doneIdx;
                  return (
                    <View key={s.key} style={styles.stepItem}>
                      <View style={[styles.stepDot, isDone && { backgroundColor: s.color }, isCurrent && { transform: [{ scale: 1.2 }] }]}>
                        <MaterialCommunityIcons name={s.icon as any} size={12} color={isDone ? "#fff" : colors.onSurface3} />
                      </View>
                      {i < STAGES.length - 1 && (
                        <View style={[styles.stepLine, i < doneIdx && { backgroundColor: s.color }]} />
                      )}
                    </View>
                  );
                })}
              </View>
              <View style={styles.stageRow}>
                {STAGES.map(s => (
                  <Text key={s.key} style={styles.stageLabel} numberOfLines={1}>{s.label}</Text>
                ))}
              </View>

              {a.stage === "offer_sent" && !a.fee_paid && (
                <Pressable testID={`adm-pay-${a.id}`} onPress={() => payFee(a)}
                           style={styles.payBtn}>
                  <MaterialCommunityIcons name="cash-lock" size={18} color="#fff" />
                  <Text style={styles.payText}>Pay ₹{a.fee_amount?.toLocaleString?.() || "25,000"} admission fee</Text>
                </Pressable>
              )}

              {a.stage === "fee_paid" && (
                <View style={styles.paidBox}>
                  <MaterialCommunityIcons name="check-decagram" size={18} color={colors.success} />
                  <Text style={styles.paidText}>Fee paid · Receipt {a.receipt}</Text>
                </View>
              )}

              {a.stage === "enrolled" && (
                <View style={[styles.paidBox, { backgroundColor: colors.brand + "18" }]}>
                  <MaterialCommunityIcons name="school" size={18} color={colors.brand} />
                  <Text style={[styles.paidText, { color: colors.brand }]}>Enrolled · Welcome!</Text>
                </View>
              )}
            </View>
          ))}
          <View style={{ height: 40 }} />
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
  hero: { padding: spacing.xl, borderRadius: radii.lg, marginBottom: spacing.lg },
  heroTitle: { color: "#fff", fontSize: 18, fontWeight: "800", marginTop: spacing.sm },
  heroSub: { color: "#fff", opacity: 0.9, marginTop: 4, fontSize: 13, lineHeight: 18 },
  applyBtn: {
    backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  applyText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  formCard: {
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  formTitle: { fontWeight: "800", color: colors.onSurface, fontSize: 15, marginBottom: spacing.md },
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", marginBottom: 6, marginTop: spacing.sm },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.md, backgroundColor: colors.surface, fontSize: 14, color: colors.onSurface,
  },
  formBtn: { flex: 1, paddingVertical: 12, borderRadius: radii.pill, alignItems: "center" },
  formBtnText: { color: "#fff", fontWeight: "700" },
  section: { fontWeight: "700", color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md, fontSize: 15 },
  admCard: {
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  admProg: { fontWeight: "800", color: colors.onSurface, fontSize: 15 },
  admCol: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
  stepper: { flexDirection: "row", alignItems: "center", marginTop: spacing.lg, paddingHorizontal: 4 },
  stepItem: { flexDirection: "row", alignItems: "center", flex: 1 },
  stepDot: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  stepLine: { flex: 1, height: 2, backgroundColor: colors.border, marginHorizontal: 2 },
  stageRow: { flexDirection: "row", marginTop: 6, paddingHorizontal: 4 },
  stageLabel: { flex: 1, fontSize: 9, color: colors.onSurface3, textAlign: "center", fontWeight: "600" },
  payBtn: {
    marginTop: spacing.md, backgroundColor: colors.warning, borderRadius: radii.pill,
    paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  payText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  paidBox: {
    marginTop: spacing.md, flexDirection: "row", alignItems: "center", gap: 8,
    padding: spacing.md, backgroundColor: colors.success + "18", borderRadius: radii.md,
  },
  paidText: { color: colors.success, fontWeight: "700" },
});
