import { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, Pressable, ScrollView, Alert, ActivityIndicator, Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing } from "@/src/theme";
import { api } from "@/src/api";

export default function Login() {
  const { user, signIn, signInDemo } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  // Once auth state is committed (user set + profile complete), navigate.
  // This avoids a race where router.replace fires before React commits setUser.
  useEffect(() => {
    if (!user) return;
    if (user.profile_complete) router.replace("/(tabs)");
    else router.replace("/complete-profile");
  }, [user, router]);

  const handleGoogle = async () => {
    setBusy(true);
    try {
      const redirect = Linking.createURL("auth");
      const url = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirect)}`;
      const result = await WebBrowser.openAuthSessionAsync(url, redirect);
      if (result.type !== "success" || !result.url) {
        setBusy(false);
        return;
      }
      // React-Native-safe parsing (URL constructor is unreliable on RN).
      const raw = result.url;
      const m = raw.match(/[#?&]session_id=([^&]+)/);
      const sid = m ? decodeURIComponent(m[1]) : null;
      if (!sid) {
        Alert.alert("Login failed", "Could not read session id from redirect.");
        setBusy(false);
        return;
      }
      const { profile_complete } = await signIn(sid);
      // Navigation handled by useEffect on `user`.
      void profile_complete;
    } catch (e: any) {
      Alert.alert("Login error", String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (role: "student" | "teacher" | "admin") => {
    setBusy(true);
    try {
      try { await api("/seed", { method: "POST" }); } catch {}
      await signInDemo(role);
      // Navigation handled by useEffect on `user`.
    } catch (e: any) {
      Alert.alert("Demo login failed", String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ flexGrow: 1 }}>
      <LinearGradient colors={[colors.brand, colors.brand2]} style={styles.hero}>
        <Text style={styles.brand}>QuestPodAI</Text>
        <Text style={styles.tag}>India's Academic Intelligence Platform</Text>
        <Text style={styles.sub}>Admit · Teach · Track · Coach · Place</Text>
      </LinearGradient>

      <View style={styles.body}>
        <Text style={styles.h1}>Welcome</Text>
        <Text style={styles.h2}>Sign in with your college email to continue.</Text>

        <Pressable
          testID="google-signin-button"
          onPress={handleGoogle}
          disabled={busy}
          style={({ pressed }) => [styles.googleBtn, pressed && { opacity: 0.85 }]}
        >
          {busy ? <ActivityIndicator color={colors.onSurface} /> : (
            <>
              <MaterialCommunityIcons name="google" size={22} color={colors.brand} />
              <Text style={styles.googleText}>Continue with Google</Text>
            </>
          )}
        </Pressable>

        <View style={styles.divider}>
          <View style={styles.dLine} />
          <Text style={styles.dText}>or try a demo</Text>
          <View style={styles.dLine} />
        </View>

        <View style={{ gap: spacing.md }}>
          <DemoCard
            testID="demo-student"
            title="Student demo"
            subtitle="Rahul Verma · CSE · Sem 5"
            icon="school"
            color={colors.brand}
            onPress={() => handleDemo("student")}
            disabled={busy}
          />
          <DemoCard
            testID="demo-teacher"
            title="Teacher demo"
            subtitle="Dr. Priya Sharma · CSE"
            icon="account-tie"
            color={colors.brand2}
            onPress={() => handleDemo("teacher")}
            disabled={busy}
          />
          <DemoCard
            testID="demo-admin"
            title="Admin demo"
            subtitle="Platform administrator"
            icon="shield-crown"
            color={colors.brand3}
            onPress={() => handleDemo("admin")}
            disabled={busy}
          />
        </View>

        <Text style={styles.foot}>
          By continuing you agree to QuestPodAI's terms and privacy policy.
        </Text>
      </View>
    </ScrollView>
  );
}

function DemoCard({ title, subtitle, icon, color, onPress, disabled, testID }: any) {
  return (
    <Pressable onPress={onPress} disabled={disabled} testID={testID}
               style={({ pressed }) => [styles.demoCard, pressed && { opacity: 0.85 }]}>
      <View style={[styles.demoIcon, { backgroundColor: color + "22" }]}>
        <MaterialCommunityIcons name={icon} size={22} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.demoTitle}>{title}</Text>
        <Text style={styles.demoSub}>{subtitle}</Text>
      </View>
      <MaterialCommunityIcons name="arrow-right" size={20} color={colors.onSurface3} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingTop: Platform.OS === "ios" ? 80 : 60, paddingBottom: 40,
    paddingHorizontal: spacing.xl, borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
  },
  brand: { fontSize: 34, fontWeight: "800", color: "#fff", letterSpacing: -1 },
  tag: { color: "#fff", opacity: 0.95, marginTop: 6, fontSize: 14 },
  sub: { color: "#fff", opacity: 0.75, marginTop: 4, fontSize: 11, letterSpacing: 1 },
  body: { padding: spacing.xl },
  h1: { fontSize: 24, fontWeight: "700", color: colors.onSurface },
  h2: { fontSize: 14, color: colors.onSurface3, marginTop: 4, marginBottom: spacing.xl },
  googleBtn: {
    height: 52, borderRadius: radii.pill, backgroundColor: colors.surface2,
    borderWidth: 1, borderColor: colors.border,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
  },
  googleText: { fontSize: 15, fontWeight: "600", color: colors.onSurface },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.xl, gap: 12 },
  dLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dText: { color: colors.onSurface3, fontSize: 12 },
  demoCard: {
    flexDirection: "row", alignItems: "center", padding: spacing.lg,
    backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, gap: spacing.md,
  },
  demoIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  demoTitle: { fontWeight: "700", color: colors.onSurface, fontSize: 15 },
  demoSub: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
  foot: { color: colors.onSurface3, fontSize: 11, textAlign: "center", marginTop: spacing.xxl },
});
