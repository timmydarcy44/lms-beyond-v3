import {
  BookOpen,
  Briefcase,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  Sparkles,
  Users,
} from "lucide-react";

const MAP = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  briefcase: Briefcase,
  sparkles: Sparkles,
  "book-open": BookOpen,
  chart: LineChart,
  "graduation-cap": GraduationCap,
} as const;

export function NavIcon({ name, className }: { name: string; className?: string }) {
  const Icon = MAP[name as keyof typeof MAP] ?? LayoutDashboard;
  return <Icon className={className ?? "h-5 w-5 shrink-0"} strokeWidth={1.85} />;
}
