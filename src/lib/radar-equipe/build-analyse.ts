import type { SupabaseClient } from "@supabase/supabase-js";
import { parseStoredDiscScores } from "@/lib/disc/disc-scoring";
import { resolveIdmcAxes } from "@/lib/idmc/idmc-display";
import { proposeFormationForSkillGap, proposedFormationToDemanderHref } from "@/lib/entreprise/skills-gap-formation-propose";
import { buildSkillsGapPayload } from "@/lib/entreprise/skills-gap-load";
import {
  IDMC_ZONES,
  idmcZoneFromScore,
  stressSignalFromScore,
  type StressSignal,
} from "@/lib/radar-equipe/constants";
import { discAdjective, discMissingAdvice, DISC_AXES } from "@/lib/radar-equipe/disc-display";
import {
  exposeCount,
  formatKAnonHeadcount,
  formatUnderTargetPill,
  K_ANON,
  teamFilterEnabled,
  trendFromCounts,
  trendLabelFr,
} from "@/lib/radar-equipe/k-anonymity";
import type { AnalyseGapCard, AnalyseKpi, AnalysePagePayload } from "@/lib/radar-equipe/analyse-types";
import { weekMondayLabelFr, weekSubtitleFr } from "@/lib/radar-equipe/week";

const GAP_COLORS = ["#FF7A59", "#7B5CFF", "#22C38E", "#3D7BFF"];
const ORG_FILTER = "all";

function moyenne(values: number[]): number | null {
  const nums = values.filter((n) => Number.isFinite(n));
  if (!nums.length) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

function stressLabel(signal: StressSignal): string {
  if (signal === "faible") return "Faible";
  if (signal === "modere") return "Modéré";
  if (signal === "eleve") return "Élevé";
  return "Critique";
}

function stressColor(score: number): string {
  if (score > 75) return "#F43F5E";
  if (score > 60) return "#F59E0B";
  return "#22C38E";
}

function cohesionLabel(score: number): string {
  if (score >= 70) return "Bonne";
  if (score >= 50) return "Correcte";
  return "Fragile";
}

function idmcLabel(zone: keyof typeof IDMC_ZONES): string {
  if (zone === "optimal") return "Optimal";
  if (zone === "attention") return "Attention";
  return "Rupture";
}

function parisHour(iso: string): { hour: number; weekend: boolean } | null {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const parts = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      weekday: "short",
      hour12: false,
    }).formatToParts(d);
    const hour = Number(parts.find((p) => p.type === "hour")?.value);
    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
    const weekend = /sam|dim|sat|sun/i.test(weekday);
    if (!Number.isFinite(hour)) return null;
    return { hour, weekend };
  } catch {
    return null;
  }
}

function isAfterHours(iso: string): boolean {
  const p = parisHour(iso);
  if (!p) return false;
  return p.weekend || p.hour >= 20 || p.hour < 7;
}

type Member = {
  id: string;
  profileId: string | null;
  equipeId: string | null;
  department: string | null;
};

export function emptyInsufficientPayload(input: {
  teams: AnalysePagePayload["teams"];
  metiers: AnalysePagePayload["metiers"];
  selectedEquipeId: string;
  diagnosticsCount: number;
}): AnalysePagePayload {
  return {
    weekLabel: weekMondayLabelFr(),
    weekSubtitle: weekSubtitleFr(),
    selectedEquipeId: input.selectedEquipeId,
    teams: input.teams,
    metiers: input.metiers,
    diagnosticsCount: input.diagnosticsCount,
    insufficient: true,
    insight: {
      sentence: "L’analyse s’affiche à partir de 5 diagnostics",
      highlights: [],
      formationsHref: null,
    },
    kpis: [],
    disc: null,
    signals: [],
    lmsTrends: [],
    gaps: [],
    moreGaps: false,
    actions: [],
  };
}

export function buildJadeAnalysePage(equipeId: string | null): AnalysePagePayload {
  const selected = !equipeId || equipeId === ORG_FILTER ? ORG_FILTER : equipeId;
  const teams: AnalysePagePayload["teams"] = [
    { id: "jade-ventes", name: "Équipe Ventes", enabled: true },
    { id: "jade-rh", name: "Équipe RH", enabled: false },
  ];
  if (selected !== ORG_FILTER && teams.some((t) => t.id === selected && !t.enabled)) {
    return emptyInsufficientPayload({
      teams,
      metiers: [
        { id: "jade-role-1", title: "Commerciale B2B" },
        { id: "jade-role-2", title: "Business developer" },
      ],
      selectedEquipeId: selected,
      diagnosticsCount: 3,
    });
  }

  const underNego = formatUnderTargetPill(7);
  const underClose = formatUnderTargetPill(5);
  const attention = formatKAnonHeadcount(6);
  const gaps: AnalyseGapCard[] = [];
  if (underNego.visible) {
    gaps.push({
      skill: "Négociation",
      metierId: "jade-role-1",
      metierTitle: "Commerciale B2B",
      underTargetPill: underNego.pill,
      meanLevel: 8,
      target: 12,
      profilesLabel: "Signal collectif · 7 profils",
      color: GAP_COLORS[0]!,
      moduleHref: "/dashboard/entreprise/formations/catalogue?q=N%C3%A9gociation",
    });
  }
  if (underClose.visible) {
    gaps.push({
      skill: "Closing",
      metierId: "jade-role-1",
      metierTitle: "Commerciale B2B",
      underTargetPill: underClose.pill,
      meanLevel: 9,
      target: 12,
      profilesLabel: "Signal collectif · 7 profils",
      color: GAP_COLORS[1]!,
      moduleHref: "/dashboard/entreprise/formations/catalogue?q=Closing",
    });
  }

  const signals: AnalysePagePayload["signals"] = [];
  if (attention.visible) {
    signals.push({
      id: "attention",
      tone: "attention",
      title: "Signal d’attention cette semaine",
      body: attention.label,
    });
  }
  signals.push({
    id: "afterHours",
    tone: "info",
    title: "Connexions hors horaires",
    body: "En hausse cette semaine. Pensez au droit à la déconnexion.",
  });

  return {
    weekLabel: weekMondayLabelFr(),
    weekSubtitle: weekSubtitleFr(),
    selectedEquipeId: selected,
    teams,
    metiers: [
      { id: "jade-role-1", title: "Commerciale B2B" },
      { id: "jade-role-2", title: "Business developer" },
    ],
    diagnosticsCount: 7,
    insufficient: false,
    insight: {
      sentence: "Votre équipe est surtout influente. Priorité : la négociation, 7 personnes sont sous la cible.",
      highlights: ["influente", "négociation", "7 personnes"],
      formationsHref: "/dashboard/entreprise/formations/catalogue?q=N%C3%A9gociation",
    },
    kpis: [
      {
        key: "idmc",
        value: 74,
        kicker: "IDMC moyen",
        label: "Optimal",
        help: "Disponibilité cognitive de l’équipe",
        tooltip: "Indice de disponibilité mentale collective, moyenne des diagnostics IDMC de l’équipe (0–100).",
        color: "#7B5CFF",
      },
      {
        key: "stress",
        value: 38,
        kicker: "Stress moyen",
        label: "Modéré",
        help: "Plus c’est bas, mieux c’est",
        tooltip: "Niveau de stress agrégé des diagnostics. Un score bas indique une charge plus soutenable.",
        color: stressColor(38),
      },
      {
        key: "cohesion",
        value: 78,
        kicker: "Cohésion",
        label: "Bonne",
        help: "Profil Stable peu représenté",
        tooltip: "Équilibre des profils DISC. Un écart fort entre axes réduit la cohésion perçue.",
        color: "#3D7BFF",
      },
      {
        key: "lms",
        value: 64,
        kicker: "Complétion LMS",
        label: "64 %",
        help: "Moyenne sur 7 jours",
        tooltip: "Progression moyenne des parcours LMS suivis par l’équipe sur 7 jours glissants.",
        color: "#FF7A59",
        suffix: "%",
      },
    ],
    disc: {
      axes: DISC_AXES.map((axis) => ({
        key: axis.key,
        label: axis.label,
        pct: { d: 22, i: 41, s: 18, c: 19 }[axis.key],
        color: axis.color,
      })),
      missingAdvice: discMissingAdvice("S"),
    },
    signals,
    lmsTrends: [
      {
        id: "afterHours",
        title: "Connexions hors horaires",
        trend: "up",
        trendLabel: "en hausse",
        count: null,
        body: "En hausse cette semaine. Pensez au droit à la déconnexion.",
      },
    ],
    gaps,
    moreGaps: false,
    actions: [
      {
        n: 1,
        title: "Atelier collectif « Gestion des priorités »",
        body: "Animé par Byound, pour toute l’équipe.",
        href: "/dashboard/entreprise/formations/demander-surmesure?theme=Gestion%20des%20priorit%C3%A9s",
        linkLabel: "Demander une proposition",
      },
      {
        n: 2,
        title: "Modules ciblés sur les écarts",
        body: "Négociation et closing, en autonomie dans le LMS.",
        href: "/dashboard/entreprise/formations/catalogue",
        linkLabel: "Assigner les modules",
      },
      {
        n: 3,
        title: "Accompagnement individuel",
        body: "Via le catalogue d’experts Byound.",
        href: "/formateurs-experts",
        linkLabel: "Voir les experts",
      },
    ],
  };
}

async function loadMembers(
  service: SupabaseClient,
  orgId: string,
): Promise<Member[]> {
  const { data } = await service
    .from("employees")
    .select("id, profile_id, equipe_id, department")
    .eq("company_id", orgId)
    .limit(800);
  return (data ?? []).map((row) => ({
    id: String(row.id),
    profileId: row.profile_id ? String(row.profile_id) : null,
    equipeId: row.equipe_id ? String(row.equipe_id) : null,
    department: row.department ? String(row.department) : null,
  }));
}

export async function buildAnalysePage(input: {
  service: SupabaseClient;
  organisationId: string;
  viewerEmail?: string | null;
  equipeId: string | null;
}): Promise<AnalysePagePayload> {
  const selected = !input.equipeId || input.equipeId === ORG_FILTER ? ORG_FILTER : input.equipeId;
  const [members, equipesRes, skills] = await Promise.all([
    loadMembers(input.service, input.organisationId),
    input.service.from("equipes").select("id, name").eq("organisation_id", input.organisationId).order("name"),
    buildSkillsGapPayload(input.service, {
      organizationId: input.organisationId,
      viewer: { email: input.viewerEmail },
    }).catch(() => null),
  ]);

  const equipeRows = (equipesRes.data ?? []) as Array<{ id: string; name: string }>;
  const profileIdsAll = members.map((m) => m.profileId).filter((id): id is string => Boolean(id));

  const completedByProfile = await loadCompletedSet(input.service, profileIdsAll);

  const teams: AnalysePagePayload["teams"] = equipeRows.map((equipe) => {
    const inTeam = members.filter((m) => m.equipeId === equipe.id);
    const n = inTeam.filter((m) => m.profileId && completedByProfile.has(m.profileId)).length;
    return { id: equipe.id, name: equipe.name, enabled: teamFilterEnabled(n) };
  });

  const metiers = (skills?.needs_with_actions ?? [])
    .map((n) => ({ id: n.metier_id, title: n.metier_title }))
    .filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i);

  const scopedMembers =
    selected === ORG_FILTER
      ? members
      : members.filter((m) => m.equipeId === selected);

  if (selected !== ORG_FILTER) {
    const team = teams.find((t) => t.id === selected);
    if (team && !team.enabled) {
      const n = scopedMembers.filter((m) => m.profileId && completedByProfile.has(m.profileId)).length;
      return emptyInsufficientPayload({
        teams,
        metiers,
        selectedEquipeId: selected,
        diagnosticsCount: n,
      });
    }
  }

  const scopedCompleted = scopedMembers.filter((m) => m.profileId && completedByProfile.has(m.profileId));
  const diagnosticsCount = scopedCompleted.length;
  if (diagnosticsCount < K_ANON) {
    return emptyInsufficientPayload({
      teams,
      metiers,
      selectedEquipeId: selected,
      diagnosticsCount,
    });
  }

  const scopedProfileIds = scopedCompleted.map((m) => m.profileId!) ;

  const [{ data: discRows }, { data: idmcRows }, { data: diagRows }] = await Promise.all([
    input.service.from("disc_resultats").select("profile_id, scores, final_profile").in("profile_id", scopedProfileIds),
    input.service.from("idmc_resultats").select("profile_id, global_score, scores").in("profile_id", scopedProfileIds),
    input.service
      .from("collaborateur_diagnostics")
      .select("idmc_score, stress_score, disc_profil")
      .in(
        "equipe_id",
        selected === ORG_FILTER ? equipeRows.map((e) => e.id) : [selected],
      )
      .eq("actif", true),
  ]);

  const idmcScores: number[] = [];
  for (const row of idmcRows ?? []) {
    const global = Number(row.global_score);
    if (Number.isFinite(global) && global > 0) {
      idmcScores.push(Math.round(global));
      continue;
    }
    const axes = resolveIdmcAxes(row.scores);
    if (axes) {
      const vals = Object.values(axes).filter((v) => typeof v === "number" && v > 0);
      if (vals.length) idmcScores.push(Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
    }
  }
  for (const row of diagRows ?? []) {
    const v = Number(row.idmc_score);
    if (Number.isFinite(v) && v > 0) idmcScores.push(v);
  }

  const stressScores: number[] = [];
  for (const row of diagRows ?? []) {
    const v = Number(row.stress_score);
    if (Number.isFinite(v) && v >= 0) stressScores.push(v);
  }

  const discCounts = { D: 0, I: 0, S: 0, C: 0 };
  for (const row of discRows ?? []) {
    const letter = String(row.final_profile ?? "").toUpperCase().replace(/[^DISC]/g, "")[0];
    if (letter === "D" || letter === "I" || letter === "S" || letter === "C") {
      discCounts[letter] += 1;
      continue;
    }
    const parsed = parseStoredDiscScores(row.scores as Record<string, unknown>);
    if (!parsed) continue;
    const ranked = (Object.entries(parsed) as Array<["D" | "I" | "S" | "C", number]>).sort((a, b) => b[1] - a[1]);
    const top = ranked[0]?.[0];
    if (top) discCounts[top] += 1;
  }
  const discTotal = Math.max(1, discCounts.D + discCounts.I + discCounts.S + discCounts.C);
  const discPct = {
    d: Math.round((discCounts.D / discTotal) * 100),
    i: Math.round((discCounts.I / discTotal) * 100),
    s: Math.round((discCounts.S / discTotal) * 100),
    c: Math.round((discCounts.C / discTotal) * 100),
  };
  const rankedDisc = (Object.entries(discCounts) as Array<["D" | "I" | "S" | "C", number]>).sort((a, b) => b[1] - a[1]);
  const dominant = rankedDisc[0]?.[0] ?? "I";
  const missing = [...rankedDisc].sort((a, b) => a[1] - b[1])[0];
  const missingPct = missing ? Math.round((missing[1] / discTotal) * 100) : 100;
  const missingLetter = missing && missingPct < 15 ? missing[0] : null;
  const spread = Math.max(discPct.d, discPct.i, discPct.s, discPct.c) - Math.min(discPct.d, discPct.i, discPct.s, discPct.c);
  const cohesion = Math.max(0, Math.min(100, 100 - spread));

  const idmcMoyen = moyenne(idmcScores);
  const stressMoyen = moyenne(stressScores);
  const lms = await loadLmsSignals(input.service, scopedProfileIds);

  const kpis: AnalyseKpi[] = [];
  if (idmcMoyen != null) {
    const zone = idmcZoneFromScore(idmcMoyen);
    kpis.push({
      key: "idmc",
      value: idmcMoyen,
      kicker: "IDMC moyen",
      label: idmcLabel(zone),
      help: "Disponibilité cognitive de l’équipe",
      tooltip: "Indice de disponibilité mentale collective, moyenne des diagnostics IDMC de l’équipe (0–100).",
      color: "#7B5CFF",
    });
  }
  if (stressMoyen != null) {
    const signal = stressSignalFromScore(stressMoyen);
    kpis.push({
      key: "stress",
      value: stressMoyen,
      kicker: "Stress moyen",
      label: stressLabel(signal),
      help: "Plus c’est bas, mieux c’est",
      tooltip: "Niveau de stress agrégé des diagnostics. Un score bas indique une charge plus soutenable.",
      color: stressColor(stressMoyen),
    });
  }
  kpis.push({
    key: "cohesion",
    value: cohesion,
    kicker: "Cohésion",
    label: cohesionLabel(cohesion),
    help: missingLetter ? `Profil ${discNounSafe(missingLetter)} peu représenté` : "Équilibre des profils DISC",
    tooltip: "Équilibre des profils DISC. Un écart fort entre axes réduit la cohésion perçue.",
    color: "#3D7BFF",
  });
  if (lms.completion != null) {
    kpis.push({
      key: "lms",
      value: lms.completion,
      kicker: "Complétion LMS",
      label: `${lms.completion} %`,
      help: "Moyenne sur 7 jours",
      tooltip: "Progression moyenne des parcours LMS suivis par l’équipe sur 7 jours glissants.",
      color: "#FF7A59",
      suffix: "%",
    });
  }

  const needs = (skills?.needs_with_actions ?? [])
    .filter((need) => need.under_target_count > 0)
    .filter((need) => {
      if (selected === ORG_FILTER) return true;
      const team = teams.find((t) => t.id === selected);
      if (!team) return true;
      return (
        (need.department && team.name.toLowerCase().includes(need.department.toLowerCase())) ||
        true
      );
    })
    .sort((a, b) => Math.abs(b.avg_gap) - Math.abs(a.avg_gap));

  const gaps: AnalyseGapCard[] = [];
  for (const need of needs) {
    const pill = formatUnderTargetPill(need.under_target_count);
    if (!pill.visible) continue;
    const profiles = exposeCount(need.evaluated_count);
    const proposal = proposeFormationForSkillGap({
      skill: need.skill,
      metier_title: need.metier_title,
      scope: need.scope,
      avg_gap: need.avg_gap,
    });
    gaps.push({
      skill: need.skill,
      metierId: need.metier_id,
      metierTitle: need.metier_title,
      underTargetPill: pill.pill,
      meanLevel: need.avg_observed,
      target: need.target,
      profilesLabel: profiles
        ? `Signal collectif · ${profiles} profils`
        : "Signal collectif · données agrégées",
      color: GAP_COLORS[gaps.length % GAP_COLORS.length]!,
      moduleHref: proposedFormationToDemanderHref(proposal, {
        skill: need.skill,
        metier_title: need.metier_title,
      }),
    });
    if (gaps.length >= 4) break;
  }

  const priorityGap = gaps[0] ?? null;
  const underForInsight = needs[0] ? formatUnderTargetPill(needs[0].under_target_count) : null;
  const adj = discAdjective(dominant);
  const highlights = [adj];
  let sentence = `Votre équipe est surtout ${adj}.`;
  if (priorityGap && underForInsight?.visible) {
    highlights.push(priorityGap.skill.toLowerCase());
    const countBit =
      needs[0]!.under_target_count >= K_ANON
        ? `${needs[0]!.under_target_count} personnes sont sous la cible`
        : "moins de 5 personnes sont sous la cible";
    if (needs[0]!.under_target_count >= K_ANON) highlights.push(`${needs[0]!.under_target_count} personnes`);
    sentence = `Votre équipe est surtout ${adj}. Priorité : la ${priorityGap.skill.toLowerCase()}, ${countBit}.`;
  }

  const attentionN = (diagRows ?? []).filter((row) => {
    const stress = Number(row.stress_score ?? 0);
    const idmc = Number(row.idmc_score ?? 0);
    return stress >= 55 || (idmc > 0 && idmc < 60);
  }).length;
  const attention = formatKAnonHeadcount(attentionN);
  const signals: AnalysePagePayload["signals"] = [];
  if (attention.visible) {
    signals.push({
      id: "attention",
      tone: "attention",
      title: "Signal d’attention cette semaine",
      body: attention.label,
    });
  }
  if (lms.afterHours) {
    signals.push({
      id: "afterHours",
      tone: "info",
      title: "Connexions hors horaires",
      body: lms.afterHours.body,
    });
  }
  if (lms.abandons) {
    signals.push({
      id: "abandons",
      tone: "info",
      title: "Abandons de parcours",
      body: lms.abandons.body,
    });
  }
  if (signals.length === 0) {
    signals.push({
      id: "ok",
      tone: "ok",
      title: "Rien à signaler cette semaine",
      body: "Aucun signal collectif à afficher pour protéger l’anonymat, ou rien à relayer.",
    });
  }

  const gapNames = gaps.map((g) => g.skill).slice(0, 3);
  const workshopTheme = priorityGap?.skill ?? "Gestion des priorités";
  const actions: AnalysePagePayload["actions"] = [
    {
      n: 1,
      title: `Atelier collectif « ${workshopTheme} »`,
      body: "Animé par Byound, pour toute l’équipe.",
      href: `/dashboard/entreprise/formations/demander-surmesure?theme=${encodeURIComponent(workshopTheme)}`,
      linkLabel: "Demander une proposition",
    },
  ];
  if (gapNames.length) {
    actions.push({
      n: 2,
      title: "Modules ciblés sur les écarts",
      body: `${gapNames.join(", ")} en autonomie dans le LMS.`,
      href: "/dashboard/entreprise/formations/catalogue",
      linkLabel: "Assigner les modules",
    });
  }
  actions.push({
    n: 3,
    title: "Accompagnement individuel",
    body: "Via le catalogue d’experts Byound.",
    href: "/formateurs-experts",
    linkLabel: "Voir les experts",
  });

  const cohesionHelp = missingLetter
    ? `Profil ${discNounSafe(missingLetter)} peu représenté`
    : "Répartition DISC de l’équipe";

  const cohesionKpi = kpis.find((k) => k.key === "cohesion");
  if (cohesionKpi) cohesionKpi.help = cohesionHelp;

  return {
    weekLabel: weekMondayLabelFr(),
    weekSubtitle: weekSubtitleFr(),
    selectedEquipeId: selected,
    teams,
    metiers,
    diagnosticsCount,
    insufficient: false,
    insight: {
      sentence,
      highlights,
      formationsHref: priorityGap
        ? `/dashboard/entreprise/formations/catalogue?q=${encodeURIComponent(priorityGap.skill)}`
        : null,
    },
    kpis,
    disc: {
      axes: DISC_AXES.map((axis) => ({
        key: axis.key,
        label: axis.label,
        pct: discPct[axis.key],
        color: axis.color,
      })),
      missingAdvice: discMissingAdvice(missingLetter),
    },
    signals,
    lmsTrends: [lms.afterHours, lms.abandons].filter(Boolean) as AnalysePagePayload["lmsTrends"],
    gaps,
    moreGaps: needs.filter((n) => formatUnderTargetPill(n.under_target_count).visible).length > 4,
    actions: actions.slice(0, 3),
  };
}

function discNounSafe(letter: string): string {
  return { D: "Décision", I: "Influence", S: "Stable", C: "Rigueur" }[letter] ?? letter;
}

async function loadCompletedSet(service: SupabaseClient, profileIds: string[]): Promise<Set<string>> {
  const set = new Set<string>();
  if (!profileIds.length) return set;
  const [disc, idmc, softLearner, softEmployee] = await Promise.all([
    service.from("disc_resultats").select("profile_id").in("profile_id", profileIds),
    service.from("idmc_resultats").select("profile_id").in("profile_id", profileIds),
    service.from("soft_skills_resultats").select("learner_id").in("learner_id", profileIds),
    service.from("soft_skills_resultats_salarie").select("learner_id").in("learner_id", profileIds),
  ]);
  const discIds = new Set((disc.data ?? []).map((r) => String(r.profile_id)));
  const idmcIds = new Set((idmc.data ?? []).map((r) => String(r.profile_id)));
  const softIds = new Set([
    ...(softLearner.data ?? []).map((r) => String(r.learner_id)),
    ...(softEmployee.data ?? []).map((r) => String(r.learner_id)),
  ]);
  for (const id of profileIds) {
    if (discIds.has(id) && idmcIds.has(id) && softIds.has(id)) set.add(id);
  }
  return set;
}

async function loadLmsSignals(service: SupabaseClient, profileIds: string[]) {
  const empty = {
    completion: null as number | null,
    afterHours: null as AnalysePagePayload["lmsTrends"][number] | null,
    abandons: null as AnalysePagePayload["lmsTrends"][number] | null,
  };
  if (!profileIds.length) return empty;

  const now = Date.now();
  const d7 = new Date(now - 7 * 86400000).toISOString();
  const d14 = new Date(now - 14 * 86400000).toISOString();

  const { data } = await service
    .from("course_progress")
    .select("user_id, progress_percent, last_accessed_at, updated_at")
    .in("user_id", profileIds)
    .limit(4000);

  const rows = data ?? [];
  if (!rows.length) return empty;

  const recent = rows.filter((r) => {
    const at = String(r.last_accessed_at ?? r.updated_at ?? "");
    return at >= d7;
  });
  const prev = rows.filter((r) => {
    const at = String(r.last_accessed_at ?? r.updated_at ?? "");
    return at >= d14 && at < d7;
  });

  const percents = recent
    .map((r) => Number(r.progress_percent))
    .filter((n) => Number.isFinite(n));
  const completion = percents.length ? Math.round(percents.reduce((a, b) => a + b, 0) / percents.length) : null;

  const afterNow = new Set(
    recent.filter((r) => isAfterHours(String(r.last_accessed_at ?? r.updated_at ?? ""))).map((r) => String(r.user_id)),
  ).size;
  const afterPrev = new Set(
    prev.filter((r) => isAfterHours(String(r.last_accessed_at ?? r.updated_at ?? ""))).map((r) => String(r.user_id)),
  ).size;

  let afterHours: AnalysePagePayload["lmsTrends"][number] | null = null;
  if (afterNow > 0 || afterPrev > 0) {
    const trend = trendFromCounts(afterNow, afterPrev);
    afterHours = {
      id: "afterHours",
      title: "Connexions hors horaires",
      trend,
      trendLabel: trendLabelFr(trend),
      count: exposeCount(afterNow),
      body:
        afterNow > 0 && afterNow < K_ANON
          ? `${trendLabelFr(trend).replace(/^./, (c) => c.toUpperCase())} cette semaine. Pensez au droit à la déconnexion.`
          : `${trendLabelFr(trend).replace(/^./, (c) => c.toUpperCase())} cette semaine. Pensez au droit à la déconnexion.`,
    };
  }

  const abandonNow = recent.filter((r) => Number(r.progress_percent) > 0 && Number(r.progress_percent) < 20).length;
  const abandonPrev = prev.filter((r) => Number(r.progress_percent) > 0 && Number(r.progress_percent) < 20).length;
  let abandons: AnalysePagePayload["lmsTrends"][number] | null = null;
  if (abandonNow > 0) {
    const trend = trendFromCounts(abandonNow, abandonPrev);
    abandons = {
      id: "abandons",
      title: "Abandons de parcours",
      trend,
      trendLabel: trendLabelFr(trend),
      count: exposeCount(abandonNow),
      body: `Tendance ${trendLabelFr(trend)} sur 7 jours glissants.`,
    };
  }

  return { completion, afterHours, abandons };
}
