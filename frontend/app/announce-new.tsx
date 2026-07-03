import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";

export default function AnnouncementNew() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const post = async () => {
    if (!title || !body) return Alert.alert("Missing", "Title and body required.");
    setBusy(true);
    try {
      await api("/announcements", { method: "POST", body: JSON.stringify({ title, body, audience: "all" }) });
      router.back();
    } catch (e: any) { Alert.alert("Error", e.message); }
    setBusy(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="close" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.h1}>New announcement</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.label}>Title</Text>
          <TextInput testID="ann-title" value={title} onChangeText={setTitle} style={styles.input}
                     placeholder="Announcement title" placeholderTextColor={colors.onSurface3} />
          <Text style={styles.label}>Message</Text>
          <TextInput testID="ann-body" value={body} onChangeText={setBody} multiline
                     style={[styles.input, { minHeight: 140, textAlignVertical: "top" }]}
                     placeholder="Write your message…" placeholderTextColor={colors.onSurface3} />
          <Pressable testID="ann-post-button" onPress={post} disabled={busy} style={styles.saveBtn}>
            <Text style={styles.saveText}>{busy ? "Posting…" : "Post announcement"}</Text>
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
