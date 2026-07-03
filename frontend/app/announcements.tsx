import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { EmptyState } from "@/src/widgets";

export default function Announcements() {
  const router = useRouter();
  const [anns, setAnns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<{ announcements: any[] }>("/announcements").then(r => { setAnns(r.announcements); setLoading(false); }).catch(() => setLoading(false)); }, []);
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Announcements</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && anns.length === 0 ? <EmptyState title="No announcements yet" /> : null}
        {anns.map(a => (
          <View key={a.id} style={styles.card} testID={`ann-${a.id}`}>
            <View style={styles.iconBox}><MaterialCommunityIcons name="bullhorn-outline" size={18} color={colors.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{a.title}</Text>
              <Text style={styles.body2}>{a.body}</Text>
              <Text style={styles.meta}>{a.author_name}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 20, fontWeight: "800", color: colors.onSurface },
  body: { padding: spacing.lg, paddingTop: 0 },
  card: {
    flexDirection: "row", gap: spacing.md, padding: spacing.lg,
    backgroundColor: colors.surface2, borderRadius: radii.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  iconBox: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brand + "18",
    alignItems: "center", justifyContent: "center",
  },
  title: { fontWeight: "700", color: colors.onSurface, fontSize: 14 },
  body2: { color: colors.onSurface2, fontSize: 13, marginTop: 4, lineHeight: 18 },
  meta: { color: colors.onSurface3, fontSize: 11, marginTop: 6, fontStyle: "italic" },
});
