const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isVirtualFollowEmployeeId(id: string | null | undefined) {
  const value = String(id ?? "").trim();
  if (!value) return true;
  if (value.startsWith("jade-emp-") || value.startsWith("edgebs-demo-")) return true;
  return !UUID_RE.test(value);
}

export type DemoFollowDocument = {
  id: string;
  document_type: string;
  title: string;
  document_date: string | null;
  notes: string | null;
  file_url: string | null;
  file_name: string | null;
  created_at: string;
};

export type DemoFollowItem = {
  id: string;
  kind: "objective" | "mission" | "formation";
  title: string;
  description: string | null;
  due_date: string | null;
  status: string;
  progress_pct: number | null;
  metric_label: string | null;
  start_value: number | null;
  current_value: number | null;
  target_value: number | null;
  visible_to_employee: boolean;
  created_at: string;
  updated_at: string;
  proof_text?: string | null;
  proof_file_path?: string | null;
  proof_file_name?: string | null;
  proof_submitted_at?: string | null;
  difficulty_text?: string | null;
  difficulty_at?: string | null;
  manager_why?: string | null;
  proof_required?: boolean;
  unit?: string | null;
  decided_at?: string | null;
  manager_name?: string | null;
  last_update_at?: string | null;
  last_update_value?: number | null;
  last_update_period?: string | null;
  checkpoint_months?: number | null;
  formation_id?: string | null;
  skill_labels?: string[];
  deliverable?: string | null;
  modules_done?: number | null;
  modules_total?: number | null;
};

export type DemoFollowThread = {
  id: string;
  mission_id: string;
  kind: "update" | "reply" | "help" | "help_resolved";
  author_role: "employee" | "manager";
  author_label: string | null;
  body: string | null;
  value: number | null;
  period_label: string | null;
  file_name: string | null;
  link_url: string | null;
  help_type: string | null;
  help_status: string | null;
  resolved_at: string | null;
  resolved_by_label: string | null;
  created_at: string;
};

type DemoFollowState = {
  documents: DemoFollowDocument[];
  items: DemoFollowItem[];
  thread: DemoFollowThread[];
  interview_prep?: string | null;
};

const g = globalThis as typeof globalThis & {
  __byoundDemoFollow?: Map<string, DemoFollowState>;
  __byoundDemoInterviewPrep?: string | null;
};

function store() {
  if (!g.__byoundDemoFollow) g.__byoundDemoFollow = new Map();
  return g.__byoundDemoFollow;
}

export function getDemoFollowState(employeeId: string): DemoFollowState {
  return store().get(employeeId) ?? { documents: [], items: [], thread: [] };
}

export function listDemoFollowItems(): DemoFollowItem[] {
  return [...store().values()].flatMap((row) => row.items);
}

export function updateDemoFollowItem(id: string, patch: Partial<DemoFollowItem>): DemoFollowItem | null {
  for (const [employeeId, state] of store()) {
    const index = state.items.findIndex((item) => item.id === id);
    if (index < 0) continue;
    const next = { ...state.items[index], ...patch, updated_at: new Date().toISOString() };
    const items = [...state.items];
    items[index] = next;
    store().set(employeeId, { ...state, items });
    return next;
  }
  return null;
}

export function rememberDemoFollowImport(
  employeeId: string,
  payload: { document: DemoFollowDocument; items: DemoFollowItem[] },
) {
  const current = getDemoFollowState(employeeId);
  store().set(employeeId, {
    documents: [payload.document, ...current.documents],
    items: [...payload.items, ...current.items],
    thread: current.thread ?? [],
    interview_prep: current.interview_prep ?? null,
  });
}

export function appendDemoFollowThread(missionId: string, entry: DemoFollowThread) {
  for (const [employeeId, state] of store()) {
    if (!state.items.some((item) => item.id === missionId) && store().size > 1) continue;
    store().set(employeeId, { ...state, thread: [entry, ...(state.thread ?? [])] });
    return;
  }
  const fallbackId = [...store().keys()][0] ?? "jade-emp-1";
  const current = getDemoFollowState(fallbackId);
  store().set(fallbackId, { ...current, thread: [entry, ...(current.thread ?? [])] });
}

export function resolveDemoHelp(threadId: string, resolvedBy: string) {
  const now = new Date().toISOString();
  for (const [employeeId, state] of store()) {
    const thread = (state.thread ?? []).map((row) =>
      row.id === threadId
        ? { ...row, help_status: "resolved", resolved_at: now, resolved_by_label: resolvedBy, kind: "help_resolved" as const }
        : row,
    );
    store().set(employeeId, { ...state, thread });
  }
}

export function ensureDemoObjectifsSeed() {
  if (listDemoFollowItems().length) return;
  const employeeId = "jade-emp-1";
  const now = new Date().toISOString();
  rememberDemoFollowImport(employeeId, {
    document: {
      id: "demo-cr-1",
      document_type: "entretien_importe",
      title: "Entretien annuel 2026",
      document_date: "2026-01-15",
      notes: null,
      file_url: null,
      file_name: null,
      created_at: now,
    },
    items: [
      {
        id: "demo-obj-ca",
        kind: "objective",
        title: "Croissance du chiffre d'affaires",
        description: null,
        due_date: "2026-12-31",
        status: "in_progress",
        progress_pct: 75,
        metric_label: "CA facturé cumulé",
        start_value: 0,
        current_value: 362000,
        target_value: 480000,
        visible_to_employee: true,
        created_at: now,
        updated_at: now,
        manager_why: "Le secteur Calvados doit porter la croissance de l'équipe cette année. Ton objectif représente un quart du plan commercial.",
        proof_required: true,
        unit: "currency_eur",
        decided_at: "2026-01-15",
        manager_name: "Claire Morel",
        last_update_at: "2026-10-31",
        last_update_value: 322000,
        last_update_period: "octobre",
        checkpoint_months: 1,
        skill_labels: ["Négociation", "Closing"],
      },
      {
        id: "demo-obj-rdv",
        kind: "objective",
        title: "Atteindre 25 rendez-vous qualifiés par mois",
        description: null,
        due_date: "2027-06-30",
        status: "in_progress",
        progress_pct: 43,
        metric_label: "rendez-vous / mois",
        start_value: 18,
        current_value: 21,
        target_value: 25,
        visible_to_employee: true,
        created_at: now,
        updated_at: now,
        manager_why: null,
        proof_required: false,
        unit: "count",
        decided_at: "2025-12-15",
        manager_name: "Claire Morel",
        last_update_at: "2026-10-21",
        last_update_value: 21,
        last_update_period: "octobre",
        checkpoint_months: 1,
      },
      {
        id: "demo-obj-remise",
        kind: "objective",
        title: "Protéger la marge : remise moyenne sous 8 %",
        description: null,
        due_date: "2027-03-31",
        status: "in_progress",
        progress_pct: 33,
        metric_label: "remise moyenne",
        start_value: 11,
        current_value: 10,
        target_value: 8,
        visible_to_employee: true,
        created_at: now,
        updated_at: now,
        unit: "percent",
        decided_at: "2026-01-15",
        manager_name: "Claire Morel",
        last_update_at: "2026-10-01",
        last_update_period: "octobre",
        checkpoint_months: 1,
      },
      {
        id: "demo-obj-vague",
        kind: "objective",
        title: "Structurer le plan commercial Calvados",
        description: null,
        due_date: "2026-12-31",
        status: "in_progress",
        progress_pct: null,
        metric_label: null,
        start_value: null,
        current_value: null,
        target_value: null,
        visible_to_employee: true,
        created_at: now,
        updated_at: now,
        decided_at: "2026-01-15",
        manager_name: "Claire Morel",
        checkpoint_months: 1,
      },
      {
        id: "demo-mis-calvados",
        kind: "mission",
        title: "Ouvrir le secteur Calvados sud",
        description: "6 nouveaux clients sur 10",
        due_date: "2026-12-31",
        status: "in_progress",
        progress_pct: 60,
        metric_label: "nouveaux clients",
        start_value: 0,
        current_value: 6,
        target_value: 10,
        visible_to_employee: true,
        created_at: now,
        updated_at: now,
        deliverable: "6 nouveaux clients sur 10",
        decided_at: "2026-01-15",
        manager_name: "Claire Morel",
        checkpoint_months: 1,
      },
      {
        id: "demo-for-nego",
        kind: "formation",
        title: "Négocier sans brader ses prix",
        description: null,
        due_date: "2027-01-31",
        status: "in_progress",
        progress_pct: 40,
        metric_label: null,
        start_value: 0,
        current_value: 2,
        target_value: 5,
        visible_to_employee: true,
        created_at: now,
        updated_at: now,
        modules_done: 2,
        modules_total: 5,
        manager_name: "Claire Morel",
        checkpoint_months: 1,
      },
      {
        id: "demo-obj-hidden",
        kind: "objective",
        title: "Note RH interne — non visible",
        description: "Ne doit jamais apparaître côté salarié",
        due_date: "2026-12-31",
        status: "in_progress",
        progress_pct: null,
        metric_label: null,
        start_value: null,
        current_value: null,
        target_value: 1,
        visible_to_employee: false,
        created_at: now,
        updated_at: now,
      },
    ],
  });
}

export function listDemoFollowThread(missionId: string): DemoFollowThread[] {
  return [...store().values()].flatMap((row) => row.thread ?? []).filter((row) => row.mission_id === missionId);
}

export function setDemoInterviewPrep(text: string) {
  g.__byoundDemoInterviewPrep = text;
}

export function getDemoInterviewPrep() {
  return g.__byoundDemoInterviewPrep ?? null;
}

export function upsertDemoFollowDocument(employeeId: string, document: DemoFollowDocument) {
  const current = getDemoFollowState(employeeId);
  const existing = current.documents.findIndex((row) => row.id === document.id);
  const documents =
    existing >= 0
      ? current.documents.map((row, index) => (index === existing ? { ...row, ...document } : row))
      : [document, ...current.documents];
  store().set(employeeId, { ...current, documents });
}
