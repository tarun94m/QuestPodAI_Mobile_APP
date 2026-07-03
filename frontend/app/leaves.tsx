import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip, EmptyState } from "@/src/widgets";

const LEAVE_TYPES = ["Casual", "Medical", "On-Duty", "Half-Day", "Event"];

export default function Leaves() {
  const router = useRouter();
  const [type, setType] = useState("Casual");
  const [fromDate, setFromDate] = useState(new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [leaves, setLeaves] = useState<any[]>([]);

  const load = async () => {
    try {
      const r = await api<{ leaves: any[] }>("/leaves?mine=true");
      setLeaves(r.leaves);
    } catch {}
  };
  useEffect(() => { load(); }, []);

  const submit = async () => {
    if (!reason.trim()) return Alert.alert("Reason required");
    setBusy(true);
    try {
      await api("/leaves", {
        method: "POST",
        body: JSON.stringify({ leave_type: type, from_date: fromDate, to_date: toDate, reason }),
      });
      setReason("");
      Alert.alert("Submitted", "Your leave request is pending approval.");
      load();
    } catch (e: any) { Alert.alert("Error", e.message); }
    setBusy(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.h1}>Leaves</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.section}>Apply for leave</Text>
          <Text style={styles.label}>Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
            {LEAVE_TYPES.map(t => <Chip key={t} label={t} active={type === t} onPress={() => setType(t)} testID={`lv-${t}`} />)}
          </ScrollView>

          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>From (YYYY-MM-DD)</Text>
              <TextInput testID="lv-from" value={fromDate} onChangeText={setFromDate} style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>To (YYYY-MM-DD)</Text>
              <TextInput testID="lv-to" value={toDate} onChangeText={setToDate} style={styles.input} />
            </View>
          </View>

          <Text style={styles.label}>Reason</Text>
          <TextInput testID="lv-reason" value={reason} onChangeText={setReason}
                     multiline placeholder="Brief reason…" placeholderTextColor={colors.onSurface3}
                     style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]} />

          <Pressable testID="lv-submit-button" onPress={submit} disabled={busy}
                     style={styles.submitBtn}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit request</Text>}
          </Pressable>

          <Text style={[styles.section, { marginTop: spacing.xxl }]}>Your leave history</Text>
          {leaves.length === 0 ? <EmptyState title="No leave requests yet" /> : null}
          {leaves.map(l => (
            <View key={l.id} style={styles.leaveCard} testID={`lv-hist-${l.id}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.leaveType}>{l.leave_type}</Text>
                <Text style={styles.leaveDate}>{l.from_date} → {l.to_date}</Text>
                <Text style={styles.leaveReason}>{l.reason}</Text>
              </View>
              <View style={[styles.statusPill, {
                backgroundColor: l.status === "approved" ? colors.success + "22"
                  : l.status === "rejected" ? colors.error + "22" : colors.warning + "22",
              }]}>
                <Text style={[styles.statusText, {
                  color: l.status === "approved" ? colors.success
                    : l.status === "rejected" ? colors.error : colors.warning,
                }]}>{l.status}</Text>
              </View>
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
  section: { fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md, fontSize: 15 },
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface3, textTransform: "uppercase", marginBottom: 6, marginTop: spacing.sm },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.md, backgroundColor: colors.surface2, fontSize: 14, color: colors.onSurface,
  },
  submitBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, alignItems: "center",
  },
  submitText: { color: "#fff", fontWeight: "700" },
  leaveCard: {
    flexDirection: "row", alignItems: "center", padding: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  leaveType: { fontWeight: "700", color: colors.onSurface },
  leaveDate: { fontSize: 12, color: colors.onSurface3, marginTop: 2 },
  leaveReason: { fontSize: 12, color: colors.onSurface2, marginTop: 4, fontStyle: "italic" },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  statusText: { fontSize: 11, fontWeight: "700", textTransform: "capitalize" },
});
