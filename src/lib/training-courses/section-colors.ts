export const SECTION_COLORS = ["#8B7BFF", "#5EA2FF", "#3FD0B8"] as const;

const CYCLE = ["#8B7BFF", "#5EA2FF", "#3FD0B8", "#F2CF6B", "#FF8A80", "#C9C2FF"] as const;

export function sectionColor(index: number): string {
  return CYCLE[((index % CYCLE.length) + CYCLE.length) % CYCLE.length]!;
}
