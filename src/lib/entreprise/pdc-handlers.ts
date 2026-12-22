import { NextResponse } from "next/server";
import { loadPdcSnapshot } from "@/lib/entreprise/load-pdc-snapshot";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { eurosToCents } from "@/lib/entreprise/pdc";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function resolveEntreprisePdcAccess(): Promise<
  | { ok: true; orgId: string; userId: string; readOnly: boolean }
  | { ok: false; status: number; error: string }
> {
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return { ok: false, status: access.status, error: access.error };
  if (!("organizationId" in access) || !access.organizationId) {
    return { ok: false, status: 400, error: "Organisation non configurée" };
  }
  return {
    ok: true,
    orgId: access.organizationId,
    userId: access.userId,
    readOnly: access.impersonationMode === "read",
  };
}

export function pdcYearFrom(value: unknown): number {
  const n = Number(value);
  const current = new Date().getFullYear();
  if (!Number.isInteger(n) || n < 2000 || n > 2100) return current;
  return n;
}

export async function pdcGetResponse(orgId: string, year: number, readOnly = false) {
  const loaded = await loadPdcSnapshot(orgId, year, { readOnly });
  if (loaded.error) return NextResponse.json({ error: loaded.error }, { status: 503 });
  return NextResponse.json(loaded.snapshot);
}

function readOnlyResponse() {
  return NextResponse.json(
    { error: "Lecture seule : vous ne pouvez pas modifier l’enveloppe depuis cet accès." },
    { status: 403 },
  );
}

export async function pdcPutResponse(
  orgId: string,
  userId: string,
  body: { year?: unknown; amount_euros?: unknown },
  readOnly = false,
) {
  if (readOnly) return readOnlyResponse();
  const year = pdcYearFrom(body.year);
  const cents = eurosToCents(String(body.amount_euros ?? ""));
  if (cents == null) {
    return NextResponse.json({ error: "Indiquez un montant PDC en euros." }, { status: 400 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const previous = await service
    .from("organization_pdc_budgets")
    .select("amount_cents")
    .eq("organization_id", orgId)
    .eq("year", year)
    .maybeSingle();
  const { error } = await service.from("organization_pdc_budgets").upsert(
    {
      organization_id: orgId,
      year,
      amount_cents: cents,
      updated_at: new Date().toISOString(),
      updated_by: userId,
    },
    { onConflict: "organization_id,year" },
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await service.from("organization_pdc_budget_events").insert({
    organization_id: orgId,
    year,
    amount_cents: cents,
    previous_amount_cents: previous.data ? Number(previous.data.amount_cents) || 0 : null,
    actor_user_id: userId,
  });
  return pdcGetResponse(orgId, year, false);
}

export async function pdcPostResponse(
  orgId: string,
  userId: string,
  body: {
    year?: unknown;
    title?: unknown;
    amount_euros?: unknown;
    funding?: unknown;
    participants?: unknown;
    organism?: unknown;
    duration_hours?: unknown;
    scheduled_at?: unknown;
    status?: unknown;
  },
  readOnly = false,
) {
  if (readOnly) return readOnlyResponse();
  const year = pdcYearFrom(body.year);
  const title = String(body.title ?? "").trim();
  const cents = eurosToCents(String(body.amount_euros ?? ""));
  const rawFunding = String(body.funding ?? "pdc");
  const funding = rawFunding === "opco" ? "opco" : rawFunding === "other" ? "other" : "pdc";
  const participants = Array.isArray(body.participants)
    ? body.participants
        .map((item) => {
          const row = item as { id?: string; name?: string };
          return { id: String(row.id ?? ""), name: String(row.name ?? "").trim() };
        })
        .filter((item) => item.name)
    : [];
  if (!title) return NextResponse.json({ error: "Indiquez l’intitulé de la formation." }, { status: 400 });
  if (cents == null || cents <= 0) {
    return NextResponse.json({ error: "Indiquez un montant en euros." }, { status: 400 });
  }
  const hours = Number(String(body.duration_hours ?? "").replace(",", "."));
  const durationMinutes =
    Number.isFinite(hours) && hours > 0 ? Math.round(hours * 60) : null;
  const organism = String(body.organism ?? "").trim() || null;
  const scheduled = String(body.scheduled_at ?? "").trim() || null;
  const status = String(body.status ?? "realized") === "planned" ? "planned" : "realized";
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const payload: Record<string, unknown> = {
    organization_id: orgId,
    year,
    title,
    amount_cents: cents,
    funding,
    participants,
    created_by: userId,
  };
  if (durationMinutes != null) payload.duration_minutes = durationMinutes;
  if (organism) payload.organism = organism;
  if (scheduled) payload.scheduled_at = scheduled;
  payload.status = status;
  const inserted = await service.from("organization_pdc_external_actions").insert(payload);
  if (inserted.error && /duration_minutes|organism|scheduled_at|status|other/i.test(inserted.error.message)) {
    const fallback = await service.from("organization_pdc_external_actions").insert({
      organization_id: orgId,
      year,
      title,
      amount_cents: cents,
      funding: funding === "other" ? "pdc" : funding,
      participants,
      created_by: userId,
    });
    if (fallback.error) return NextResponse.json({ error: fallback.error.message }, { status: 500 });
  } else if (inserted.error) {
    return NextResponse.json({ error: inserted.error.message }, { status: 500 });
  }
  return pdcGetResponse(orgId, year, false);
}

export async function pdcDeleteResponse(orgId: string, id: string, year: number, readOnly = false) {
  if (readOnly) return readOnlyResponse();
  if (!id) return NextResponse.json({ error: "Identifiant requis" }, { status: 400 });
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { error } = await service
    .from("organization_pdc_external_actions")
    .delete()
    .eq("id", id)
    .eq("organization_id", orgId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return pdcGetResponse(orgId, year, false);
}
