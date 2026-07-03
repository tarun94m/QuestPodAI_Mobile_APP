// QuestPodAI design tokens
export const colors = {
  surface: "#F8FAFC",
  onSurface: "#0F172A",
  surface2: "#FFFFFF",
  onSurface2: "#334155",
  surface3: "#F1F5F9",
  onSurface3: "#475569",
  surfaceInverse: "#1E1B4B",
  onSurfaceInverse: "#F1F5F9",

  brand: "#4F46E5",
  brandDark: "#4338CA",
  onBrand: "#FFFFFF",
  brand2: "#7C3AED",
  onBrand2: "#FFFFFF",
  brand3: "#0D9488",
  onBrand3: "#FFFFFF",

  success: "#16A34A",
  warning: "#D97706",
  error: "#DC2626",
  info: "#0D9488",

  border: "#E2E8F0",
  borderStrong: "#94A3B8",
  divider: "#CBD5E1",

  // grade badge palette
  gradeO: "#15803D",
  gradeAPlus: "#16A34A",
  gradeA: "#0D9488",
  gradeBPlus: "#4F46E5",
  gradeB: "#D97706",
  gradeC: "#EA580C",
  gradeF: "#DC2626",
};

export const radii = { sm: 6, md: 12, lg: 20, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };

export function gradeFromPct(pct: number): { grade: string; color: string } {
  if (pct >= 90) return { grade: "O", color: colors.gradeO };
  if (pct >= 80) return { grade: "A+", color: colors.gradeAPlus };
  if (pct >= 70) return { grade: "A", color: colors.gradeA };
  if (pct >= 60) return { grade: "B+", color: colors.gradeBPlus };
  if (pct >= 50) return { grade: "B", color: colors.gradeB };
  if (pct >= 40) return { grade: "C", color: colors.gradeC };
  return { grade: "F", color: colors.gradeF };
}
