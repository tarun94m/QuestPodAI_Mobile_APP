import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip } from "@/src/widgets";

export default function Pay() {
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string; amount?: string; ref?: string; title?: string }>();
  const kind = (params.kind as string) || "placement_processing";
  const amount = parseFloat((params.amount as string) || "500");
  const ref = (params.ref as string) || "";
  const title = (params.title as string) || "Processing fee";

  const [method, setMethod] = useState<"card" | "upi" | "netbanking">("upi");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);

  const pay = async () => {
    setBusy(true);
    try {
      const { order } = await api<{ order: any }>("/payments/order", {
        method: "POST",
        body: JSON.stringify({ kind, amount, currency: "INR", reference_id: ref, description: title }),
      });
      // Simulate gateway delay
      await new Promise(r => setTimeout(r, 1200));
      const r = await api<{ receipt: string; order: any }>("/payments/confirm", {
        method: "POST",
        body: JSON.stringify({ order_id: order.id, method }),
      });
      setResult(r);
    } catch (e: any) { Alert.alert("Payment error", e.message); }
    setBusy(false);
  };

  if (result) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.successCard}>
            <View style={styles.tickCircle}>
              <MaterialCommunityIcons name="check-bold" size={40} color="#fff" />
            </View>
            <Text style={styles.successTitle}>Payment successful</Text>
            <Text style={styles.successSub}>{title}</Text>
            <View style={styles.receiptBox}>
              <Row label="Amount" value={`₹${amount.toFixed(2)}`} />
              <Row label="Method" value={method.toUpperCase()} />
              <Row label="Receipt" value={result.receipt} />
              <Row label="Status" value="PAID" color={colors.success} />
            </View>
            <View style={styles.mockBanner}>
              <MaterialCommunityIcons name="alert-circle-outline" size={14} color={colors.warning} />
              <Text style={styles.mockText}>MOCKED payment — no real gateway was charged.</Text>
            </View>
            <Pressable testID="pay-done" onPress={() => router.back()} style={styles.doneBtn}>
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} testID="pay-back">
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Payment</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.summary}>
          <Text style={styles.sumLabel}>{title}</Text>
          <Text style={styles.sumAmount}>₹{amount.toFixed(2)}</Text>
          <Text style={styles.sumRef}>{ref || "Ref: " + Math.random().toString(36).slice(2, 8).toUpperCase()}</Text>
        </LinearGradient>

        <Text style={styles.section}>Choose method</Text>
        <View style={styles.methods}>
          {(["upi", "card", "netbanking"] as const).map(m => (
            <Pressable key={m} testID={`pay-method-${m}`} onPress={() => setMethod(m)}
                       style={[styles.methodCard, method === m && styles.methodCardSel]}>
              <MaterialCommunityIcons
                name={m === "upi" ? "cellphone" : m === "card" ? "credit-card-outline" : "bank-outline"}
                size={22} color={method === m ? colors.brand : colors.onSurface2} />
              <Text style={[styles.methodText, method === m && { color: colors.brand, fontWeight: "800" }]}>
                {m.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.mockBanner}>
          <MaterialCommunityIcons name="shield-lock-outline" size={14} color={colors.warning} />
          <Text style={styles.mockText}>Mock gateway — production ready to plug Razorpay/Stripe.</Text>
        </View>

        <Pressable testID="pay-confirm-button" onPress={pay} disabled={busy}
                   style={[styles.payBtn, busy && { opacity: 0.7 }]}>
          {busy ? <ActivityIndicator color="#fff" /> :
            <><MaterialCommunityIcons name="lock-check" size={18} color="#fff" />
              <Text style={styles.payText}>Pay ₹{amount.toFixed(2)}</Text></>}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, color }: any) {
  return (
    <View style={styles.receiptRow}>
      <Text style={styles.receiptLabel}>{label}</Text>
      <Text style={[styles.receiptValue, color && { color, fontWeight: "800" }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 22, fontWeight: "800", color: colors.onSurface },
  body: { padding: spacing.lg },
  summary: { padding: spacing.xl, borderRadius: radii.lg, alignItems: "center" },
  sumLabel: { color: "#fff", fontSize: 13, opacity: 0.9 },
  sumAmount: { color: "#fff", fontSize: 36, fontWeight: "800", marginTop: 4 },
  sumRef: { color: "#fff", opacity: 0.8, fontSize: 12, marginTop: 4 },
  section: { fontWeight: "700", color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md, fontSize: 15 },
  methods: { gap: spacing.sm },
  methodCard: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    padding: spacing.lg, backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 2, borderColor: colors.border,
  },
  methodCardSel: { borderColor: colors.brand, backgroundColor: colors.brand + "10" },
  methodText: { color: colors.onSurface2, fontWeight: "600" },
  mockBanner: {
    flexDirection: "row", alignItems: "center", gap: 6, padding: spacing.sm, marginTop: spacing.md,
    backgroundColor: colors.warning + "15", borderRadius: radii.sm,
  },
  mockText: { color: colors.warning, fontSize: 11, fontWeight: "600", flex: 1 },
  payBtn: {
    marginTop: spacing.xl, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  payText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  successCard: { alignItems: "center", padding: spacing.xl },
  tickCircle: {
    width: 88, height: 88, borderRadius: 44, backgroundColor: colors.success,
    alignItems: "center", justifyContent: "center", marginBottom: spacing.lg,
  },
  successTitle: { fontSize: 22, fontWeight: "800", color: colors.onSurface },
  successSub: { color: colors.onSurface3, marginTop: 4 },
  receiptBox: {
    width: "100%", marginTop: spacing.xl, backgroundColor: colors.surface2,
    borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg,
  },
  receiptRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  receiptLabel: { color: colors.onSurface3, fontSize: 13 },
  receiptValue: { color: colors.onSurface, fontWeight: "700", fontSize: 13 },
  doneBtn: {
    marginTop: spacing.xl, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, paddingHorizontal: 48,
  },
  doneText: { color: "#fff", fontWeight: "700" },
});
