import { unstable_cache } from "next/cache";
import { getServiceRoleClient } from "@/lib/supabase/server";
import type { ControlNavCounts } from "@/lib/control/nav";
import {
  isIncomingInboxDossier,
  isIncomingSurmesureInboxDossier,
} from "@/lib/formation-dossier/constants";
import { looksLikeTestAccount, looksLikeTestDeal } from "@/lib/control/test-account";

const EMPTY: ControlNavCounts = {
  pipelineLate: 0,
  admissionsReview: 0,
  cfaProspectsNew: 0,
  expertsPending: 0,
  opcoToFile: 0,
  incomingDemandes: 0,
  incomingSurmesure: 0,
};

async function loadControlNavCounts(): Promise<ControlNavCounts> {
  try {
  const db = getServiceRoleClient();
  if (!db) return EMPTY;
  const today = new Date().toISOString().slice(0, 10);

  const [pipeline, admissions, experts, incoming, prospects] = await Promise.all([
    db
      .from("crm_pipeline_deals")
      .select("company_name, email, is_test")
      .lt("next_action_date", today)
      .or("pipeline_type.is.null,pipeline_type.eq.btob"),
    db.from("cfa_applications").select("email, first_name, last_name").eq("status", "review"),
    db
      .from("experts")
      .select("email")
      .or("review_status.eq.pending_review,review_status.is.null"),
    db
      .from("formation_dossiers")
      .select("id, source, status, notes")
      .eq("status", "qualification")
      .in("source", ["dashboard_request", "site_request", "surmesure_request"]),
    db
      .from("cfa_applications")
      .select("email, first_name, last_name, is_test")
      .eq("status", "prospect")
      .eq("prospect_status", "new"),
  ]);

  let pipelineRows = pipeline.error ? [] : pipeline.data ?? [];
  if (pipeline.error && /is_test/i.test(pipeline.error.message)) {
    const retry = await db
      .from("crm_pipeline_deals")
      .select("company_name, email")
      .lt("next_action_date", today)
      .or("pipeline_type.is.null,pipeline_type.eq.btob");
    pipelineRows = retry.error ? [] : retry.data ?? [];
  }
  const admissionRows = admissions.error ? [] : admissions.data ?? [];
  const expertRows = experts.error ? [] : experts.data ?? [];
  const incomingRows = incoming.error ? [] : incoming.data ?? [];
  const incomingCount = incomingRows.filter((row) => isIncomingInboxDossier(row)).length;
  const incomingSurmesureCount = incomingRows.filter((row) => isIncomingSurmesureInboxDossier(row)).length;
  let prospectRows = prospects.error ? [] : prospects.data ?? [];
  if (prospects.error && /prospect_status|is_test|schema cache/i.test(prospects.error.message)) {
    prospectRows = [];
  }

  return {
    pipelineLate: pipelineRows.filter((row) => !looksLikeTestDeal(row)).length,
    cfaProspectsNew: prospectRows.filter(
      (row) =>
        row.is_test !== true &&
        !looksLikeTestAccount({ email: row.email, name: `${row.first_name ?? ""} ${row.last_name ?? ""}` }),
    ).length,
    admissionsReview: admissions.error
      ? 0
      : admissionRows.filter((row) => !looksLikeTestAccount({ email: row.email, name: `${row.first_name ?? ""} ${row.last_name ?? ""}` })).length,
    expertsPending: experts.error
      ? 0
      : expertRows.filter((row) => !looksLikeTestAccount({ email: row.email })).length,
    opcoToFile: 0,
    incomingDemandes: incomingCount,
    incomingSurmesure: incomingSurmesureCount,
  };
  } catch {
    return EMPTY;
  }
}

export const getControlNavCounts = unstable_cache(loadControlNavCounts, ["control-nav-counts"], {
  // Pastille demandes : aussi rafraîchie côté client (formation-incoming-changed).
  revalidate: 15,
});
