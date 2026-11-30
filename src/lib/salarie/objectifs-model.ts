import {
  formatFrNumber,
  formatMeasureLine,
  inferUnit,
  needsUpdate,
  objectiveProgressPct,
  type ObjectiveUnit,
} from "@/lib/entreprise/follow-objective-math";

export type ObjectifRow = {
  id: string;
  kind: "objective" | "mission" | "formation";
  title: string;
  description: string | null;
  due_date: string | null;
  status: string;
  metric_label: string | null;
  start_value: number | null;
  current_value: number | null;
  target_value: number | null;
  deliverable: string | null;
  manager_why: string | null;
  proof_required: boolean;
  unit: ObjectiveUnit;
  decided_at: string | null;
  manager_name: string | null;
  last_update_at: string | null;
  last_update_value: number | null;
  last_update_period: string | null;
  checkpoint_months: number | null;
  formation_id: string | null;
  skill_labels: string[];
  proof_file_name: string | null;
  visible_to_employee?: boolean;
  created_at: string;
};

export type ObjectifUiStatus = "needs_update" | "needs_clarification" | "in_progress" | "completed";

export function toObjectifRow(raw: Record<string, unknown>): ObjectifRow {
  const kindRaw = String(raw.kind ?? "mission");
  const kind = kindRaw === "objective" || kindRaw === "formation" ? kindRaw : "mission";
  const start = raw.start_value != null ? Number(raw.start_value) : null;
  const current = raw.current_value != null ? Number(raw.current_value) : raw.last_update_value != null ? Number(raw.last_update_value) : null;
  const target = raw.target_value != null ? Number(raw.target_value) : null;
  return {
    id: String(raw.id),
    kind,
    title: String(raw.title ?? ""),
    description: raw.description ? String(raw.description) : null,
    due_date: raw.due_date ? String(raw.due_date).slice(0, 10) : null,
    status: String(raw.status ?? "in_progress"),
    metric_label: raw.metric_label ? String(raw.metric_label) : null,
    start_value: Number.isFinite(start) ? start : null,
    current_value: Number.isFinite(current) ? current : null,
    target_value: Number.isFinite(target) ? target : null,
    deliverable: raw.deliverable ? String(raw.deliverable) : null,
    manager_why: raw.manager_why ? String(raw.manager_why) : null,
    proof_required: raw.proof_required === true,
    unit: (raw.unit as ObjectiveUnit) || inferUnit(String(raw.metric_label ?? ""), String(raw.title ?? "")),
    decided_at: raw.decided_at ? String(raw.decided_at).slice(0, 10) : raw.created_at ? String(raw.created_at).slice(0, 10) : null,
    manager_name: raw.manager_name ? String(raw.manager_name) : null,
    last_update_at: raw.last_update_at ? String(raw.last_update_at) : null,
    last_update_value: raw.last_update_value != null ? Number(raw.last_update_value) : null,
    last_update_period: raw.last_update_period ? String(raw.last_update_period) : null,
    checkpoint_months: raw.checkpoint_months != null ? Number(raw.checkpoint_months) : 1,
    formation_id: raw.formation_id ? String(raw.formation_id) : null,
    skill_labels: Array.isArray(raw.skill_labels) ? raw.skill_labels.map(String) : [],
    proof_file_name: raw.proof_file_name ? String(raw.proof_file_name) : null,
    visible_to_employee: raw.visible_to_employee !== false,
    created_at: String(raw.created_at ?? new Date().toISOString()),
  };
}

export function publicObjectif(row: ObjectifRow) {
  const uiStatus: ObjectifUiStatus =
    row.status === "completed"
      ? "completed"
      : row.target_value == null && row.kind === "objective"
        ? "needs_clarification"
        : needsUpdate({
            lastUpdateAt: row.last_update_at,
            checkpointMonths: row.checkpoint_months,
            decidedAt: row.decided_at,
            status: row.status,
          })
          ? "needs_update"
          : "in_progress";
  const progress = objectiveProgressPct(row.start_value, row.current_value, row.target_value);
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    due_date: row.due_date,
    ui_status: uiStatus,
    metric_label: row.metric_label,
    start_value: row.start_value,
    current_value: row.current_value,
    target_value: row.target_value,
    deliverable: row.deliverable,
    manager_why: row.manager_why,
    proof_required: row.proof_required,
    unit: row.unit,
    decided_at: row.decided_at,
    manager_name: row.manager_name,
    last_update_at: row.last_update_at,
    last_update_period: row.last_update_period,
    checkpoint_months: row.checkpoint_months,
    formation_id: row.formation_id,
    skill_labels: row.skill_labels,
    progress_pct: progress,
    measure_line: formatMeasureLine({
      start: row.start_value,
      current: row.current_value,
      target: row.target_value,
      unit: row.unit,
      metricLabel: row.metric_label,
      lastPeriodLabel: row.last_update_period,
    }),
    current_label: row.current_value != null ? formatFrNumber(row.current_value, row.unit) : null,
    target_label: row.target_value != null ? formatFrNumber(row.target_value, row.unit) : null,
  };
}
