import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors, radii, spacing } from "@/src/theme";
import { SectionHeader } from "@/src/widgets";

const FEATURES = [
  { key: "coach", title: "Academic Coach", sub: "Personalised study plan", icon: "brain", color: colors.brand, route: "/ai-coach" },
  { key: "interview", title: "Mock Interview", sub: "Practice & get feedback", icon: "microphone", color: colors.brand2, route: "/interview" },
  { key: "resume", title: "Resume Builder", sub: "ATS-optimised", icon: "file-account-outline", color: colors.brand3, route: "/resume" },
  { key: "aptitude", title: "Aptitude Tests", sub: "Company-specific packs", icon: "abacus", color: colors.warning, route: "/aptitude" },
  { key: "chatbot", title: "Ask AI Assistant", sub: "Answer any doubt", icon: "chat-processing-outline", color: colors.info, route: "/chatbot" },
  { key: "quiz-gen", title: "Quiz Practice", sub: "AI-generated questions", icon: "clipboard-list-outline", color: colors.error, route: "/quizzes" },
];

export default function AIHub() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.body}>
        <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.hero}>
          <MaterialCommunityIcons name="robot-happy-outline" size={30} color="#fff" />
          <Text style={styles.heroTitle}>AI Hub</Text>
          <Text style={styles.heroSub}>Six intelligent tools built to accelerate your career.</Text>
        </LinearGradient>

        <SectionHeader title="Explore" />
        <View style={styles.grid}>
          {FEATURES.map(f => (
            <Pressable key={f.key} testID={`ai-${f.key}`} onPress={() => router.push(f.route as any)} style={styles.card}>
              <View style={[styles.icon, { backgroundColor: f.color + "18" }]}>
                <MaterialCommunityIcons name={f.icon as any} size={24} color={f.color} />
              </View>
              <Text style={styles.title}>{f.title}</Text>
              <Text style={styles.sub}>{f.sub}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  body: { padding: spacing.lg, paddingBottom: 40 },
  hero: {
    padding: spacing.xl, borderRadius: radii.lg, marginBottom: spacing.lg,
  },
  heroTitle: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: spacing.sm },
  heroSub: { color: "#fff", opacity: 0.9, marginTop: 4, fontSize: 13 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  card: {
    width: "48%", padding: spacing.lg, backgroundColor: colors.surface2,
    borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border,
  },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  title: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  sub: { fontSize: 12, color: colors.onSurface3, marginTop: 2 },
});
