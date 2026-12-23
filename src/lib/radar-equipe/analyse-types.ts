import type { TrendDirection } from "@/lib/radar-equipe/k-anonymity";

export type AnalyseTeamOption = {
  id: string;
  name: string;
  enabled: boolean;
};

export type AnalyseMetierOption = {
  id: string;
  title: string;
};

export type AnalyseKpi = {
  key: "idmc" | "stress" | "cohesion" | "lms";
  value: number;
  kicker: string;
  label: string;
  help: string;
  tooltip: string;
  color: string;
  suffix?: string;
};

export type AnalyseDiscAxis = {
  key: "d" | "i" | "s" | "c";
  label: string;
  pct: number;
  color: string;
};

export type AnalyseWeakSignal = {
  id: string;
  tone: "attention" | "info" | "ok";
  title: string;
  body: string;
};

export type AnalyseGapCard = {
  skill: string;
  metierId: string;
  metierTitle: string;
  underTargetPill: string;
  meanLevel: number;
  target: number;
  profilesLabel: string;
  color: string;
  moduleHref: string;
};

export type AnalyseAction = {
  n: 1 | 2 | 3;
  title: string;
  body: string;
  href: string;
  linkLabel: string;
};

export type AnalyseLmsTrend = {
  id: "afterHours" | "abandons";
  title: string;
  trend: TrendDirection;
  trendLabel: string;
  count: number | null;
  body: string;
};

export type AnalysePagePayload = {
  weekLabel: string;
  weekSubtitle: string;
  selectedEquipeId: string;
  teams: AnalyseTeamOption[];
  metiers: AnalyseMetierOption[];
  diagnosticsCount: number;
  insufficient: boolean;
  insight: {
    sentence: string;
    highlights: string[];
    formationsHref: string | null;
  } | null;
  kpis: AnalyseKpi[];
  disc: {
    axes: AnalyseDiscAxis[];
    missingAdvice: string | null;
  } | null;
  signals: AnalyseWeakSignal[];
  lmsTrends: AnalyseLmsTrend[];
  gaps: AnalyseGapCard[];
  moreGaps: boolean;
  actions: AnalyseAction[];
};
