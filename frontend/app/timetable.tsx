import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing } from "@/src/theme";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export default function Timetable() {
  const router = useRouter();
  const { user } = useAuth();
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = user?.role === "teacher" ? `?teacher_id=${user.user_id}` : "?batch=CSE-5A";
    api<{ slots: any[] }>(`/timetable${q}`).then(r => { setSlots(r.slots); setLoading(false); }).catch(() => setLoading(false));
  }, [user]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.h1}>Timetable</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {loading ? <ActivityIndicator color={colors.brand} /> : null}
        {DAYS.map((d, di) => {
          const daySlots = slots.filter(s => s.day_of_week === di).sort((a, b) => a.period_number - b.period_number);
          if (daySlots.length === 0) return null;
          return (
            <View key={d} style={{ marginBottom: spacing.lg }}>
              <Text style={styles.dayTitle}>{d}</Text>
              {daySlots.map(s => (
                <View key={s.id} style={styles.slot}>
                  <View style={styles.timeBox}>
                    <Text style={styles.timeText}>{s.start_time}</Text>
                    <Text style={styles.timeText}>{s.end_time}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subject}>{s.subject}</Text>
                    <Text style={styles.meta}>{s.teacher_name} · {s.room}</Text>
                  </View>
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  h1: { fontSize: 22, fontWeight: "800", color: colors.onSurface },
  body: { padding: spacing.lg },
  dayTitle: { fontSize: 14, fontWeight: "800", color: colors.brand, marginBottom: spacing.sm, textTransform: "uppercase", letterSpacing: 0.5 },
  slot: {
    flexDirection: "row", padding: spacing.md, backgroundColor: colors.surface2,
    borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm, gap: spacing.md,
    alignItems: "center",
  },
  timeBox: { width: 60 },
  timeText: { fontSize: 11, color: colors.onSurface3, fontWeight: "600" },
  subject: { color: colors.onSurface, fontWeight: "700", fontSize: 14 },
  meta: { color: colors.onSurface3, fontSize: 12, marginTop: 2 },
});
