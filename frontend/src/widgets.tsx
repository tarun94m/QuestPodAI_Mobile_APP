import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { colors, radii, spacing, gradeFromPct } from "./theme";

export function GradeBadge({ pct, size = 44 }: { pct: number; size?: number }) {
  const { grade, color } = gradeFromPct(pct);
  return (
    <View style={[styles.gradeBadge, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]}
          testID={`grade-badge-${grade}`}>
      <Text style={styles.gradeText}>{grade}</Text>
    </View>
  );
}

export function RingChart({ pct, size = 96, stroke = 10, color = colors.brand, label }: {
  pct: number; size?: number; stroke?: number; color?: string; label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.border} strokeWidth={stroke} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke}
                  strokeDasharray={c} strokeDashoffset={offset} fill="none" strokeLinecap="round" />
        </G>
      </Svg>
      <View style={{ position: "absolute", alignItems: "center" }}>
        <Text style={{ fontSize: size * 0.24, fontWeight: "700", color: colors.onSurface }}>
          {Math.round(clamped)}%
        </Text>
        {label ? <Text style={{ fontSize: 10, color: colors.onSurface3 }}>{label}</Text> : null}
      </View>
    </View>
  );
}

export function StatCard({ label, value, sub, color = colors.brand, testID }: {
  label: string; value: string | number; sub?: string; color?: string; testID?: string;
}) {
  return (
    <View style={styles.statCard} testID={testID}>
      <View style={[styles.statBar, { backgroundColor: color }]} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </View>
  );
}

export function Chip({ label, active, onPress, testID }: {
  label: string; active?: boolean; onPress?: () => void; testID?: string;
}) {
  return (
    <Pressable onPress={onPress} testID={testID}
               style={[styles.chip, active && { backgroundColor: colors.brand, borderColor: colors.brand }]}>
      <Text style={[styles.chipText, active && { color: colors.onBrand }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: {
  title: string; action?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gradeBadge: { alignItems: "center", justifyContent: "center" },
  gradeText: { color: "#fff", fontWeight: "800", fontSize: 14 },
  statCard: {
    flex: 1, backgroundColor: colors.surface2, borderRadius: radii.lg,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden",
  },
  statBar: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  statLabel: { fontSize: 12, color: colors.onSurface3, marginBottom: 4 },
  statValue: { fontSize: 22, fontWeight: "700", color: colors.onSurface },
  statSub: { fontSize: 11, color: colors.onSurface3, marginTop: 2 },
  chip: {
    height: 36, paddingHorizontal: 14, borderRadius: radii.pill,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2,
    justifyContent: "center", flexShrink: 0,
  },
  chipText: { fontSize: 13, color: colors.onSurface2, fontWeight: "600" },
  empty: { padding: spacing.xxl, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: colors.onSurface, marginBottom: 4 },
  emptySub: { fontSize: 13, color: colors.onSurface3, textAlign: "center" },
  sectionHead: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginBottom: spacing.md, marginTop: spacing.lg,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface },
  sectionAction: { fontSize: 13, color: colors.brand, fontWeight: "600" },
});
