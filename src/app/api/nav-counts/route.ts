import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { countLateAgendaActions } from "@/lib/control/agenda/load";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { getControlNavCounts } from "@/lib/control/nav-counts";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { loadOrgBillingHub } from "@/lib/entreprise/list-org-billing-hub";
import type { NavCounts } from "@/lib/nav/types";
import { listProposedSurMesureForOrg } from "@/lib/training-courses/surmesure-proposals-server";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CACHE_MS = 60_000;
const cache = new Map<string, { at: number; counts: NavCounts }>();

function volume(value: number): { value: number; tone: "volume" } {
  return { value, tone: "volume" };
}

export async function GET(request: NextRequest) {
  const space = request.nextUrl.searchParams.get("space") || "";
  if (space !== "entreprise") {
    return NextResponse.json({ error: "SPACE_UNSUPPORTED" }, { status: 400 });
  }

  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const key = `${space}:${access.organizationId}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return NextResponse.json({ counts: cached.counts }, { headers: { "Cache-Control": "private, max-age=60" } });
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "NO_DB" }, { status: 500 });

  const orgId = access.organizationId;
  const [employees, offers, proposals, billing] = await Promise.all([
    db.from("employees").select("id", { count: "exact", head: true }).eq("company_id", orgId),
    db.from("job_offers").select("id, status").eq("school_id", orgId),
    listProposedSurMesureForOrg(orgId),
    loadOrgBillingHub(db, orgId).catch(() => null),
  ]);

  const openJobs = (offers.data ?? []).filter((row) => {
    const status = String((row as { status?: string }).status ?? "").toLowerCase();
    return status !== "closed" && status !== "cloturee" && status !== "draft" && status !== "brouillon" && status !== "archived";
  }).length;

  const pendingProposals = (proposals.courses ?? []).filter((course) => {
    const status = String(course.proposal_status ?? "");
    if (status === "accepted" || status === "refused" || status === "expired") return false;
    return status === "proposed" || status === "change_requested" || Boolean(course.proposed_at);
  }).length;

  let docsUrgent = 0;
  if (billing) {
    docsUrgent =
      (billing.quotesToSign?.count ?? 0) +
      billing.groups.filter((group) => group.urgency === "a_regler").length;
  }

  const counts: NavCounts = {
    teamSize: volume(employees.count ?? 0),
    openJobs: volume(openJobs),
    pendingProposals: { value: pendingProposals, tone: "wait", context: "en attente" },
    docsUrgent: { value: docsUrgent, tone: "urgent", context: "à signer" },
  };

  cache.set(key, { at: Date.now(), counts });
  return NextResponse.json({ counts }, { headers: { "Cache-Control": "private, max-age=60" } });
}
