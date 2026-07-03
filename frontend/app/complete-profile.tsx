import { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing } from "@/src/theme";
import { Chip } from "@/src/widgets";

export default function CompleteProfile() {
  const { user, completeProfile } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<"student" | "teacher" | "admin">(user?.role || "student");
  const [dept, setDept] = useState(user?.department || "");
  const [college, setCollege] = useState(user?.college || "");
  const [programme, setProgramme] = useState(user?.programme || "");
  const [semester, setSemester] = useState(String(user?.semester || 1));
  const [phone, setPhone] = useState(user?.phone || "");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!dept || !college) {
      Alert.alert("Missing info", "Please enter your department and college.");
      return;
    }
    setBusy(true);
    try {
      await completeProfile({
        role, department: dept, college, programme,
        semester: parseInt(semester || "1"), phone,
      });
      router.replace("/(tabs)");
    } catch (e: any) {
      Alert.alert("Failed", String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.surface }}
                          behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Complete your profile</Text>
        <Text style={styles.subtitle}>Tell us who you are — this powers your personalised experience.</Text>

        <Text style={styles.label}>I am a</Text>
        <View style={styles.rolesRow}>
          <Chip label="Student" active={role === "student"} onPress={() => setRole("student")} testID="role-student" />
          <Chip label="Teacher" active={role === "teacher"} onPress={() => setRole("teacher")} testID="role-teacher" />
          <Chip label="Admin" active={role === "admin"} onPress={() => setRole("admin")} testID="role-admin" />
        </View>

        <Field label="College / Institution" value={college} onChange={setCollege}
               placeholder="QuestPod Institute of Technology" testID="input-college" />
        <Field label="Department" value={dept} onChange={setDept}
               placeholder="Computer Science" testID="input-department" />

        {role === "student" && (
          <>
            <Field label="Programme" value={programme} onChange={setProgramme}
                   placeholder="B.Tech CSE" testID="input-programme" />
            <Field label="Semester" value={semester} onChange={setSemester}
                   placeholder="5" keyboardType="numeric" testID="input-semester" />
          </>
        )}

        <Field label="Phone (optional)" value={phone} onChange={setPhone}
               placeholder="+91 …" keyboardType="phone-pad" testID="input-phone" />

        <Pressable testID="submit-profile-button"
                   onPress={submit} disabled={busy}
                   style={({ pressed }) => [styles.submit, pressed && { opacity: 0.85 }]}>
          <Text style={styles.submitText}>{busy ? "Saving…" : "Continue"}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, value, onChange, placeholder, keyboardType, testID }: any) {
  return (
    <View style={{ marginTop: spacing.lg }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput testID={testID} value={value} onChangeText={onChange} placeholder={placeholder}
                 placeholderTextColor={colors.onSurface3} keyboardType={keyboardType}
                 style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, paddingTop: 80 },
  title: { fontSize: 26, fontWeight: "800", color: colors.onSurface },
  subtitle: { color: colors.onSurface3, marginTop: 4, marginBottom: spacing.xl },
  label: { fontSize: 12, fontWeight: "600", color: colors.onSurface2, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    padding: spacing.md, fontSize: 15, color: colors.onSurface,
    backgroundColor: colors.surface2,
  },
  rolesRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.lg },
  submit: {
    marginTop: spacing.xxl, backgroundColor: colors.brand, borderRadius: radii.pill,
    height: 52, alignItems: "center", justifyContent: "center",
  },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
