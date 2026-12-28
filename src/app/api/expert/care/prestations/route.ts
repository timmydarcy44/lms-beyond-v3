import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSession } from "@/lib/auth/session";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { CARE_SQL_HINT, careWriteError, missingRelation, requireCareExpert } from "@/lib/expert/care-auth";
import { readJadeOverrides, writeJadeOverrides } from "@/lib/expert/space-server";
import { ensureCareProfile, ensureDefaultCareService } from "@/lib/care/ensure-profile";
import { revalidateCarePublicProfile } from "@/lib/care/revalidate-profile";
import { parseRegistrationMeta } from "@/lib/expert/expert-registration-meta";
import { eurosToCents } from "@/lib/entreprise/offer-conditions";
import type { CarePrestation } from "@/lib/expert/care-prestations";
import type { CareDomain } from "@/lib/care/domains";

function asPrestation(row: {
  id: unknown;
  name?: unknown;
  price_cents?: unknown;
  active?: unknown;
  description?: unknown;
}): CarePrestation {
  const cents = Number(row.price_cents);
  const description = String(row.description ?? "").trim();
  return {
    id: String(row.id),
    label: String(row.name ?? "").trim() || "Prestation",
    cents: Number.isFinite(cents) && cents > 0 ? Math.round(cents) : null,
    builtin: false,
    ...(description ? { description } : {}),
  };
}

async function listServices(db: SupabaseClient, expertId: string) {
  const { data, error } = await db
    .from("care_services")
    .select("id, name, price_cents, active, position, description")
    .eq("expert_id", expertId)
    .order("position");
  if (error) return { error, prestations: [] as CarePrestation[] };
  return {
    error: null,
    prestations: (data ?? []).filter((row) => row.active !== false).map(asPrestation),
  };
}

async function migrateLegacyCatalog(db: SupabaseClient, expertId: string) {
  const { data: existing } = await db.from("care_services").select("id").eq("expert_id", expertId).limit(1);
  if (existing?.length) return;
  const expert = await db.from("experts").select("references").eq("id", expertId).maybeSingle();
  const stored = parseRegistrationMeta(expert.data?.references)?.care_prestations ?? [];
  if (!stored.length) return;
  await ensureCareProfile(db, expertId);
  await db.from("care_services").insert(
    stored.map((item, index) => ({
      expert_id: expertId,
      position: index,
      name: item.label,
      domain: "famille" as CareDomain,
      description: "",
      duration_min: 60,
      formats: ["visio", "cabinet"],
      price_cents: item.cents ?? 0,
      active: true,
    })),
  );
}

async function jadePrestations() {
  const overrides = await readJadeOverrides();
  return overrides.carePrestations ?? [];
}

export async function GET() {
  const session = await getSession();
  if (isJadeDemoEmail(session?.email)) {
    return NextResponse.json({ prestations: await jadePrestations() });
  }
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  try {
    await ensureCareProfile(gate.db, gate.expertId, { rewriteSlug: false });
    await migrateLegacyCatalog(gate.db, gate.expertId);
    await ensureDefaultCareService(gate.db, gate.expertId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Profil Care indisponible";
    return NextResponse.json({ error: /does not exist|schema cache/i.test(message) ? CARE_SQL_HINT : message, prestations: [] }, { status: 200 });
  }
  const listed = await listServices(gate.db, gate.expertId);
  if (listed.error) {
    return NextResponse.json(
      { error: missingRelation(listed.error) ? CARE_SQL_HINT : listed.error.message, prestations: [] },
      { status: missingRelation(listed.error) ? 200 : 500 },
    );
  }
  return NextResponse.json({ prestations: listed.prestations });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    label?: string;
    amount?: string;
    cents?: number | null;
    description?: string;
  } | null;
  const label = body?.label?.trim() ?? "";
  const description = body?.description?.trim() ?? "";
  if (!label) return NextResponse.json({ error: "Indiquez le nom de la prestation." }, { status: 400 });
  const cents = body?.cents == null && body?.amount == null ? 0 : body.cents != null ? Math.max(0, Math.round(body.cents)) : eurosToCents(String(body.amount ?? "")) ?? 0;
  const session = await getSession();
  if (isJadeDemoEmail(session?.email)) {
    const current = await readJadeOverrides();
    const next = [
      ...(current.carePrestations ?? []),
      { id: crypto.randomUUID(), label, cents: cents > 0 ? cents : null, builtin: false, ...(description ? { description } : {}) },
    ];
    await writeJadeOverrides({ ...current, carePrestations: next });
    return NextResponse.json({ ok: true, prestations: next });
  }
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  try {
    await ensureCareProfile(gate.db, gate.expertId, { rewriteSlug: false });
  } catch (error) {
    return NextResponse.json({ error: careWriteError(error instanceof Error ? error.message : "Profil Care indisponible") }, { status: 500 });
  }
  const { data: last } = await gate.db.from("care_services").select("position").eq("expert_id", gate.expertId).order("position", { ascending: false }).limit(1).maybeSingle();
  const payload = {
    expert_id: gate.expertId,
    position: Number(last?.position ?? -1) + 1,
    name: label,
    domain: "famille" as const,
    description,
    duration_min: 60,
    formats: ["visio", "cabinet"],
    price_cents: cents,
    active: true,
  };
  let { error } = await gate.db.from("care_services").insert(payload);
  if (error && /care_domain|invalid input value for enum/i.test(error.message)) {
    const retry = await gate.db.from("care_services").insert({ ...payload, domain: "emotions" });
    error = retry.error;
  }
  if (error && /care_session_format|invalid input value for enum/i.test(error.message)) {
    const retry = await gate.db.from("care_services").insert({ ...payload, formats: ["visio"] });
    error = retry.error;
  }
  if (error) return NextResponse.json({ error: careWriteError(error.message) }, { status: 500 });
  const { data: profile } = await gate.db.from("care_profiles").select("slug").eq("expert_id", gate.expertId).maybeSingle();
  if (profile?.slug) revalidateCarePublicProfile(String(profile.slug));
  const listed = await listServices(gate.db, gate.expertId);
  return NextResponse.json({ ok: true, prestations: listed.prestations });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    id?: string;
    label?: string;
    amount?: string;
    cents?: number | null;
    free?: boolean;
    description?: string;
  } | null;
  const session = await getSession();
  if (isJadeDemoEmail(session?.email)) {
    const id = body?.id?.trim() ?? "";
    const current = await readJadeOverrides();
    const cents = body?.free ? null : body?.cents !== undefined ? body.cents : eurosToCents(String(body?.amount ?? "")) ?? null;
    const next = (current.carePrestations ?? []).map((item) =>
      item.id === id
        ? {
            ...item,
            label: body?.label?.trim() || item.label,
            cents: body?.free ? null : cents ?? item.cents,
            description: body?.description !== undefined ? String(body.description).trim() : item.description,
          }
        : item,
    );
    await writeJadeOverrides({ ...current, carePrestations: next });
    return NextResponse.json({ ok: true, prestations: next });
  }
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const id = body?.id?.trim() ?? "";
  if (!id) return NextResponse.json({ error: "Prestation requise" }, { status: 400 });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Cette prestation ne peut pas être modifiée ici." }, { status: 400 });
  }
  const { data: current } = await gate.db.from("care_services").select("id, name, price_cents, description").eq("id", id).eq("expert_id", gate.expertId).maybeSingle();
  if (!current) return NextResponse.json({ error: "Prestation introuvable" }, { status: 404 });
  const label = body?.label?.trim() || String(current.name);
  const description = body?.description !== undefined ? String(body.description).trim() : String(current.description ?? "");
  const cents = body?.free
    ? 0
    : body?.cents !== undefined
      ? body.cents == null
        ? 0
        : Math.max(0, Math.round(body.cents))
      : body?.amount !== undefined
        ? eurosToCents(String(body.amount ?? "")) ?? 0
        : Number(current.price_cents) || 0;
  const { error } = await gate.db.from("care_services").update({ name: label, price_cents: cents, description }).eq("id", id).eq("expert_id", gate.expertId);
  if (error) return NextResponse.json({ error: careWriteError(error.message) }, { status: 500 });
  const { data: profile } = await gate.db.from("care_profiles").select("slug").eq("expert_id", gate.expertId).maybeSingle();
  if (profile?.slug) revalidateCarePublicProfile(String(profile.slug));
  const listed = await listServices(gate.db, gate.expertId);
  return NextResponse.json({ ok: true, prestations: listed.prestations });
}

export async function DELETE(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  const session = await getSession();
  if (isJadeDemoEmail(session?.email)) {
    const id = body?.id?.trim() ?? "";
    const current = await readJadeOverrides();
    const next = (current.carePrestations ?? []).filter((item) => item.id !== id);
    await writeJadeOverrides({ ...current, carePrestations: next });
    return NextResponse.json({ ok: true, prestations: next });
  }
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const id = body?.id?.trim() ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Cette prestation ne peut pas être supprimée ici." }, { status: 400 });
  }
  const { data: booked } = await gate.db.from("care_bookings").select("id").eq("service_id", id).eq("expert_id", gate.expertId).limit(1);
  if (booked?.length) {
    const { error } = await gate.db.from("care_services").update({ active: false }).eq("id", id).eq("expert_id", gate.expertId);
    if (error) return NextResponse.json({ error: careWriteError(error.message) }, { status: 500 });
  } else {
    const { error } = await gate.db.from("care_services").delete().eq("id", id).eq("expert_id", gate.expertId);
    if (error) return NextResponse.json({ error: careWriteError(error.message) }, { status: 500 });
  }
  const { data: profile } = await gate.db.from("care_profiles").select("slug").eq("expert_id", gate.expertId).maybeSingle();
  if (profile?.slug) revalidateCarePublicProfile(String(profile.slug));
  const listed = await listServices(gate.db, gate.expertId);
  return NextResponse.json({ ok: true, prestations: listed.prestations });
}
