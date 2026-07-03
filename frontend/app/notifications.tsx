import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { EmptyState } from "@/src/widgets";

export default function Notifications() {
  const router = useRouter();
  const [notifs, setNotifs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ notifications: any[] }>("/notifications");
      setNotifs(r.notifications);
    } catch {}
    setLoading(false); setRefresh(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const markRead = async (id: string) => {
    await api(`/notifications/${id}/read`, { method: "POST" });
    load();
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Notifications</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}
                  refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {!loading && notifs.length === 0 ? <EmptyState title="You're all caught up!" /> : null}
        {notifs.map(n => (
          <Pressable key={n.id} onPress={() => markRead(n.id)} testID={`notif-${n.id}`}
                     style={[styles.card, !n.is_read && styles.unread]}>
            <View style={styles.icon}>
              <MaterialCommunityIcons name="bell-outline" size={18} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, !n.is_read && { fontWeight: "800" }]}>{n.title}</Text>
              <Text style={styles.body2} numberOfLines={2}>{n.body}</Text>
            </View>
            {!n.is_read && <View style={styles.dot} />}
          </Pressable>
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
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    padding: spacing.md, backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  unread: { borderLeftWidth: 3, borderLeftColor: colors.brand },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.brand + "18", alignItems: "center", justifyContent: "center" },
  title: { fontWeight: "600", color: colors.onSurface },
  body2: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand },
});
