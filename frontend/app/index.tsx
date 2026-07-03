import { useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/src/auth";
import { colors } from "@/src/theme";

export default function Index() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
    } else if (!user.profile_complete) {
      router.replace("/complete-profile");
    } else {
      router.replace("/(tabs)");
    }
  }, [user, loading, router]);

  return (
    <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.container}>
      <Text style={styles.logo}>QuestPodAI</Text>
      <Text style={styles.tagline}>Academic Intelligence Platform</Text>
      <Text style={styles.sub}>Admit · Teach · Track · Coach · Place</Text>
      <ActivityIndicator color="#fff" style={{ marginTop: 24 }} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  logo: { fontSize: 42, fontWeight: "800", color: "#fff", letterSpacing: -1 },
  tagline: { fontSize: 16, color: "#fff", marginTop: 8, opacity: 0.95 },
  sub: { fontSize: 12, color: "#fff", marginTop: 6, opacity: 0.75, letterSpacing: 1 },
});
