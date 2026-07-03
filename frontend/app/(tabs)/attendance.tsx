import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";
import { Chip } from "@/src/widgets";

type Status = "present" | "absent" | "late";

export default function TeacherAttendance() {
  const [courses, setCourses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [entries, setEntries] = useState<Record<string, Status>>({});
  const [courseId, setCourseId] = useState<string>("");
  const [topic, setTopic] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const c = await api<{ courses: any[] }>("/courses");
      setCourses(c.courses);
      if (c.courses[0]) setCourseId(c.courses[0].id);
      const u = await api<{ users: any[] }>("/users?role=student");
      setStudents(u.users);
      const init: Record<string, Status> = {};
      u.users.forEach(s => (init[s.user_id] = "present"));
      setEntries(init);
    })().catch(() => {});
  }, []);

  const toggleStatus = (id: string) => {
    const seq: Status[] = ["present", "late", "absent"];
    setEntries(e => ({ ...e, [id]: seq[(seq.indexOf(e[id]) + 1) % 3] }));
  };

  const save = async () => {
    if (!courseId) return;
    setSaving(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      await api("/attendance", {
        method: "POST",
        body: JSON.stringify({
          course_id: courseId,
          date: today,
          topic_covered: topic,
          entries: Object.entries(entries).map(([sid, st]) => ({ student_id: sid, status: st })),
        }),
      });
      Alert.alert("Saved", "Attendance recorded for today.");
    } catch (e: any) { Alert.alert("Error", e.message); }
    setSaving(false);
  };

  const counts = { present: 0, late: 0, absent: 0 };
  Object.values(entries).forEach(s => counts[s]++);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Attendance</Text>
        <Text style={styles.h2}>Mark today's session</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.label}>Course</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {courses.map(c => (
            <Chip key={c.id} label={c.title} active={courseId === c.id} onPress={() => setCourseId(c.id)} testID={`course-chip-${c.id}`} />
          ))}
        </ScrollView>

        <View style={styles.summaryRow}>
          <SummaryChip label="Present" count={counts.present} color={colors.success} />
          <SummaryChip label="Late" count={counts.late} color={colors.warning} />
          <SummaryChip label="Absent" count={counts.absent} color={colors.error} />
        </View>

        {students.map(s => (
          <Pressable key={s.user_id} onPress={() => toggleStatus(s.user_id)}
                     testID={`att-${s.user_id}`} style={styles.studentRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{s.name.slice(0, 1)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stuName}>{s.name}</Text>
              <Text style={styles.stuId}>{s.student_id}</Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: statusColor(entries[s.user_id]) + "22" }]}>
              <Text style={[styles.statusText, { color: statusColor(entries[s.user_id]) }]}>
                {(entries[s.user_id] || "present").toUpperCase()}
              </Text>
            </View>
          </Pressable>
        ))}

        <Pressable testID="save-attendance-button" onPress={save} disabled={saving}
                   style={styles.saveBtn}>
          <MaterialCommunityIcons name="check-circle-outline" size={20} color="#fff" />
          <Text style={styles.saveText}>{saving ? "Saving…" : "Submit attendance"}</Text>
        </Pressable>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const statusColor = (s: Status = "present") =>
  s === "present" ? colors.success : s === "late" ? colors.warning : colors.error;

function SummaryChip({ label, count, color }: any) {
  return (
    <View style={[styles.summary, { borderColor: color }]}>
      <Text style={[styles.summaryCount, { color }]}>{count}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: 26, fontWeight: "800", color: colors.onSurface },
  h2: { color: colors.onSurface3, fontSize: 13 },
  body: { padding: spacing.lg, paddingTop: 0 },
  label: { fontSize: 12, fontWeight: "700", color: colors.onSurface2, marginBottom: spacing.sm, textTransform: "uppercase" },
  chipRow: { gap: spacing.sm, paddingRight: spacing.lg, paddingBottom: spacing.md },
  summaryRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg },
  summary: {
    flex: 1, borderWidth: 1, borderRadius: radii.md, padding: spacing.md, alignItems: "center",
    backgroundColor: colors.surface2,
  },
  summaryCount: { fontSize: 22, fontWeight: "800" },
  summaryLabel: { fontSize: 11, color: colors.onSurface3, marginTop: 2 },
  studentRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    padding: spacing.md, backgroundColor: colors.surface2, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brand + "18",
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontWeight: "800", color: colors.brand },
  stuName: { fontWeight: "700", color: colors.onSurface },
  stuId: { fontSize: 11, color: colors.onSurface3, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill },
  statusText: { fontSize: 10, fontWeight: "800" },
  saveBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand, borderRadius: radii.pill,
    paddingVertical: 14, alignItems: "center", justifyContent: "center",
    flexDirection: "row", gap: 8,
  },
  saveText: { color: "#fff", fontWeight: "700" },
});
