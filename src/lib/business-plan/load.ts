import { computeExercise, dedupeCharges, fiscalMonths, monthKey } from "@/lib/business-plan/compute";
import {
  SEED_ADMISSIONS_2028,
  SEED_CHARGES,
  SEED_EXERCICE_END,
  SEED_EXERCICE_START,
  SEED_HYPOTHESES,
  SEED_VOLUMES,
} from "@/lib/business-plan/seed";
import { VOLUME_INDICATORS, type BpActivity, type BpCharge, type BpHypothesis, type BpVolumes } from "@/lib/business-plan/types";
import { loadRealized } from "@/lib/business-plan/realized";
import type { getServiceRoleClient } from "@/lib/supabase/server";

type Db = NonNullable<ReturnType<typeof getServiceRoleClient>>;

function num(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function volumesFromRows(
  months: string[],
  rows: Array<{ month: string; activity: string; indicator: string; value: number }>,
): BpVolumes {
  const lookup = (activity: string, indicator: string) =>
    months.map((month) => {
      const row = rows.find((item) => item.month === month && item.activity === activity && item.indicator === indicator);
      return row ? row.value : 0;
    });
  return {
    businessFormations: lookup("business", "formations"),
    schoolContractsStarted: lookup("school", "contrats_demarres"),
    licencesActiveClients: lookup("licences", "clients_actifs"),
    careFormations: lookup("care", "formations"),
    carePraticienParcours: lookup("care", "parcours_praticiens"),
    careSubscribers: lookup("care", "praticiens_abonnes"),
  };
}

export async function ensureSeededExercise(db: Db, exerciceId: string, startsOn: string) {
  if (startsOn !== SEED_EXERCICE_START) return;
  const existingHypo = await db.from("bp_hypotheses").select("id").eq("exercice_id", exerciceId).limit(1);
  const existingCharges = await db.from("bp_charges").select("id").eq("exercice_id", exerciceId).limit(1);
  const hasHypo = Boolean((existingHypo.data ?? []).length);
  const hasCharges = Boolean((existingCharges.data ?? []).length);
  if (hasHypo && hasCharges) return;

  if (!hasHypo) {
  await db.from("bp_hypotheses").insert(
    SEED_HYPOTHESES.map((row) => ({
      exercice_id: exerciceId,
      key: row.key,
      label: row.label,
      value: row.value,
      unit: row.unit,
      comment: row.comment,
    })),
  );
  }

  const months = fiscalMonths("2027-09-01", "2028-08-31");
  const volumeRows: Array<Record<string, unknown>> = [];
  (Object.keys(SEED_VOLUMES) as Array<keyof BpVolumes>).forEach((key) => {
    const meta = VOLUME_INDICATORS[key];
    const series = SEED_VOLUMES[key];
    months.forEach((month, index) => {
      volumeRows.push({
        exercice_id: exerciceId,
        month: `${month}-01`,
        activity: meta.activity,
        indicator: meta.indicator,
        value: series[index] ?? 0,
      });
    });
  });
  SEED_ADMISSIONS_2028.forEach((value, index) => {
    const month = `2028-${String(index + 1).padStart(2, "0")}-01`;
    volumeRows.push({
      exercice_id: exerciceId,
      month,
      activity: "school",
      indicator: "admissions",
      value,
    });
  });
  if (volumeRows.length) {
    const existingObj = await db.from("bp_objectifs_mensuels").select("id").eq("exercice_id", exerciceId).limit(1);
    if (!(existingObj.data ?? []).length) await db.from("bp_objectifs_mensuels").insert(volumeRows);
  }

  if (!hasCharges) {
  await db.from("bp_charges").insert(
    SEED_CHARGES.map((row) => ({
      exercice_id: exerciceId,
      label: row.label,
      category: row.category,
      amount: row.amount,
      periodicity: row.periodicity,
      month: row.month ? `${row.month}-01` : null,
      status: row.status,
      comment: row.comment,
    })),
  );
  }
}

async function applyDeferredCommercialStart(db: Db, exerciceId: string, startsOn: string) {
  if (startsOn !== SEED_EXERCICE_START) return;
  const months = fiscalMonths(SEED_EXERCICE_START, SEED_EXERCICE_END);
  const rows: Array<Record<string, unknown>> = [];
  (Object.keys(SEED_VOLUMES) as Array<keyof BpVolumes>).forEach((key) => {
    const meta = VOLUME_INDICATORS[key];
    SEED_VOLUMES[key].forEach((value, index) => {
      const month = months[index];
      if (!month) return;
      const forceSchool = key === "schoolContractsStarted";
      const firstQuarter = index < 4;
      if (!forceSchool && !firstQuarter) return;
      rows.push({
        exercice_id: exerciceId,
        month: `${month}-01`,
        activity: meta.activity,
        indicator: meta.indicator,
        value,
      });
    });
  });
  if (rows.length) {
    await db.from("bp_objectifs_mensuels").upsert(rows, { onConflict: "exercice_id,month,activity,indicator" });
  }
  await db
    .from("bp_objectifs_mensuels")
    .update({ value: 0 })
    .eq("exercice_id", exerciceId)
    .eq("activity", "school")
    .eq("indicator", "admissions")
    .gte("month", "2027-01-01")
    .lt("month", "2028-01-01");
}

async function ensureCatalogHypotheses(db: Db, exerciceId: string) {
  const keys = [
    "business_day_price",
    "licences_rh_price",
    "licences_lms_price",
    "licences_recruit_price",
    "studio_average_price",
    "opco_payment_delay_days",
  ];
  const existing = await db.from("bp_hypotheses").select("key").eq("exercice_id", exerciceId).in("key", keys);
  const have = new Set((existing.data ?? []).map((row) => String(row.key)));
  const missing = SEED_HYPOTHESES.filter((row) => keys.includes(row.key) && !have.has(row.key));
  if (!missing.length) return;
  await db.from("bp_hypotheses").insert(
    missing.map((row) => ({
      exercice_id: exerciceId,
      key: row.key,
      label: row.label,
      value: row.value,
      unit: row.unit,
      comment: row.comment,
    })),
  );
}

async function ensureOpeningCash(db: Db, exerciceId: string) {
  const opening = SEED_HYPOTHESES.find((row) => row.key === "tresorerie_ouverture");
  if (!opening) return;
  const existing = await db
    .from("bp_hypotheses")
    .select("id")
    .eq("exercice_id", exerciceId)
    .eq("key", "tresorerie_ouverture")
    .maybeSingle();
  if (existing.data) return;
  await db.from("bp_hypotheses").upsert(
    {
      exercice_id: exerciceId,
      key: opening.key,
      label: opening.label,
      value: opening.value,
      unit: opening.unit,
      comment: opening.comment,
    },
    { onConflict: "exercice_id,key" },
  );
}

export async function listExercices(db: Db) {
  const rows = await db.from("bp_exercices").select("id, label, starts_on, ends_on, vat_exempt_training, status").order("starts_on");
  return rows.data ?? [];
}

export async function loadBusinessPlan(db: Db, exerciceId?: string) {
  const exercices = await listExercices(db);
  const selected =
    exercices.find((row) => row.id === exerciceId) ??
    exercices.find((row) => row.status === "actif") ??
    exercices[exercices.length - 1];
  if (!selected) return { exercices: [], exercice: null, plan: null, hypotheses: [] as BpHypothesis[], charges: [] as BpCharge[], admissions: [] as number[], realized: null, canEdit: true };

  await ensureSeededExercise(db, selected.id, String(selected.starts_on).slice(0, 10));
  await ensureOpeningCash(db, selected.id);
  await ensureCatalogHypotheses(db, selected.id);
  await applyDeferredCommercialStart(db, selected.id, String(selected.starts_on).slice(0, 10));

  const [hypoRes, objRes, chargeRes] = await Promise.all([
    db.from("bp_hypotheses").select("id, key, label, value, unit, comment").eq("exercice_id", selected.id),
    db.from("bp_objectifs_mensuels").select("id, month, activity, indicator, value").eq("exercice_id", selected.id),
    db.from("bp_charges").select("id, label, category, amount, periodicity, month, status, comment").eq("exercice_id", selected.id),
  ]);

  const hypotheses: BpHypothesis[] = (hypoRes.data ?? []).map((row) => ({
    id: row.id,
    key: String(row.key),
    label: String(row.label),
    value: num(row.value),
    unit: String(row.unit),
    comment: String(row.comment ?? ""),
  }));
  const objectives = (objRes.data ?? []).map((row) => ({
    month: monthKey(String(row.month)),
    activity: String(row.activity) as BpActivity,
    indicator: String(row.indicator),
    value: num(row.value),
  }));
  const charges: BpCharge[] = dedupeCharges(
    (chargeRes.data ?? []).map((row) => ({
      id: row.id,
      label: String(row.label),
      category: row.category === "variable" ? "variable" : "fixe",
      amount: num(row.amount),
      periodicity: (row.periodicity as BpCharge["periodicity"]) || "mensuelle",
      month: row.month ? monthKey(String(row.month)) : null,
      status: row.status === "estimation" ? "estimation" : "valide",
      comment: String(row.comment ?? ""),
    })),
  );

  const months = fiscalMonths(String(selected.starts_on), String(selected.ends_on));
  const volumes = volumesFromRows(months, objectives);
  const admissionsMonths = Array.from({ length: 9 }, (_, index) => `2028-${String(index + 1).padStart(2, "0")}`);
  const admissions = admissionsMonths.map((month) => {
    const row = objectives.find((item) => item.month === month && item.indicator === "admissions");
    return row?.value ?? 0;
  });

  const plan = computeExercise({
    startDate: String(selected.starts_on),
    endDate: String(selected.ends_on),
    hypotheses: hypotheses.length ? hypotheses : SEED_HYPOTHESES,
    volumes,
    charges,
  });
  const realized = await loadRealized(db, {
    start: String(selected.starts_on),
    end: String(selected.ends_on),
    months,
  });

  return { exercices, exercice: selected, plan, hypotheses, charges, admissions, objectives, realized };
}
