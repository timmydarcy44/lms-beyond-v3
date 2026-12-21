import { NextResponse } from "next/server";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { loadPdcSnapshot } from "@/lib/entreprise/load-pdc-snapshot";
import { eurosToCents } from "@/lib/entreprise/pdc";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function yearFrom(value: unknown): number {
  const n = Number(value);
  const current = new Date().getFullYear();
  if (!Number.isInteger(n) || n < 2000 || n > 2100) return current;
  return n;
}

export async function GET(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const year = yearFrom(new URL(request.url).searchParams.get("year"));
  const loaded = await loadPdcSnapshot(access.organizationId, year);
  if (loaded.error) return NextResponse.json({ error: loaded.error }, { status: 503 });
  return NextResponse.json(loaded.snapshot);
}

export async function PUT(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const body = (await request.json().catch(() => ({}))) as { year?: unknown; amount_euros?: unknown };
  const year = yearFrom(body.year);
  const cents = eurosToCents(String(body.amount_euros ?? ""));
  if (cents == null) {
    return NextResponse.json({ error: "Indiquez un montant PDC en euros." }, { status: 400 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { error } = await service.from("organization_pdc_budgets").upsert(
    {
      organization_id: access.organizationId,
      year,
      amount_cents: cents,
      updated_at: new Date().toISOString(),
      updated_by: access.userId,
    },
    { onConflict: "organization_id,year" },
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const loaded = await loadPdcSnapshot(access.organizationId, year);
  return NextResponse.json(loaded.snapshot);
}

export async function POST(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const body = (await request.json().catch(() => ({}))) as {
    year?: unknown;
    title?: unknown;
    amount_euros?: unknown;
    funding?: unknown;
    participants?: unknown;
  };
  const year = yearFrom(body.year);
  const title = String(body.title ?? "").trim();
  const cents = eurosToCents(String(body.amount_euros ?? ""));
  const funding = String(body.funding ?? "pdc") === "opco" ? "opco" : "pdc";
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
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { error } = await service.from("organization_pdc_external_actions").insert({
    organization_id: access.organizationId,
    year,
    title,
    amount_cents: cents,
    funding,
    participants,
    created_by: access.userId,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const loaded = await loadPdcSnapshot(access.organizationId, year);
  return NextResponse.json(loaded.snapshot);
}

export async function DELETE(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const id = String(new URL(request.url).searchParams.get("id") ?? "").trim();
  const year = yearFrom(new URL(request.url).searchParams.get("year"));
  if (!id) return NextResponse.json({ error: "Identifiant requis" }, { status: 400 });
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { error } = await service
    .from("organization_pdc_external_actions")
    .delete()
    .eq("id", id)
    .eq("organization_id", access.organizationId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const loaded = await loadPdcSnapshot(access.organizationId, year);
  return NextResponse.json(loaded.snapshot);
}
