"use server";

import { getSession } from "@/lib/auth/session";
import { slugifyCareName } from "@/lib/care/completeness";
import { formatPersonName } from "@/lib/care/person-name";
import { sendCareCancellationEmails } from "@/lib/care/booking-emails";
import { loadCareBookingByToken } from "@/lib/care/load-booking";
import { revalidateCarePublicProfile } from "@/lib/care/revalidate-profile";
import { CARE_DOMAIN_IDS, type CareDomain } from "@/lib/care/domains";
import { resolveCareExpertId } from "@/lib/expert/care-auth";
import { requireCarePage } from "@/lib/expert/care-page";
import { getServiceRoleClient } from "@/lib/supabase/server";
import type { CareSessionFormat } from "@/lib/care/available-slots";
import { formatExperienceDates } from "@/lib/expert/expert-experiences";

type Result = { ok: true } | { ok: false; message: string };

async function actor() {
  await requireCarePage();
  const session = await getSession();
  const db = getServiceRoleClient();
  if (!session?.id || !db) return null;
  const id = (await resolveCareExpertId(session.id, session.email)) ?? session.id;
  return { id, db };
}

function asFormats(value: unknown): CareSessionFormat[] {
  return (Array.isArray(value) ? value : []).filter((item): item is CareSessionFormat => item === "cabinet" || item === "visio");
}

async function insertParcoursRows(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  table: "care_experiences" | "care_trainings",
  rows: Array<Record<string, unknown>>,
) {
  const first = await db.from(table).insert(rows);
  if (!first.error) return first;
  if (!/logo_url/i.test(first.error.message ?? "")) return first;
  return db.from(table).insert(rows.map(({ logo_url: _logo, ...rest }) => rest));
}

export async function saveCarePublicProfile(payload: {
  display_name: string;
  slug: string;
  title: string;
  tagline: string;
  headline: string;
  bio: string;
  approach: string;
  avatar_url: string | null;
  domains: string[];
  publics: string[];
  city: string;
  address: string;
  offers_cabinet: boolean;
  offers_visio: boolean;
  languages: string[];
  payment_methods: string[];
  cancellation_hours: number;
  published: boolean;
  services: Array<{
    id?: string;
    name: string;
    domain: string;
    description: string;
    duration_min: number;
    formats: string[];
    price_cents: number;
    active: boolean;
  }>;
  experiences: Array<{ id?: string; period_label: string; role: string; organization: string; description: string; logo_url?: string | null }>;
  trainings: Array<{ id?: string; year: string; title: string; organization: string; logo_url?: string | null }>;
}): Promise<Result> {
  const ctx = await actor();
  if (!ctx) return { ok: false, message: "Session expirée." };
  const domains = payload.domains.filter((item): item is CareDomain => CARE_DOMAIN_IDS.includes(item as CareDomain));
  const services = payload.services.map((item, index) => ({
    ...item,
    position: index,
    domain: (CARE_DOMAIN_IDS.includes(item.domain as CareDomain) ? item.domain : "famille") as CareDomain,
    formats: asFormats(item.formats),
    duration_min: Math.max(1, Number(item.duration_min) || 60),
    price_cents: Math.max(0, Math.round(Number(item.price_cents) || 0)),
  }));
  if (services.some((item) => !item.formats.length)) {
    return { ok: false, message: "Chaque prestation doit proposer au moins un format." };
  }
  const { data: current } = await ctx.db.from("care_profiles").select("slug").eq("expert_id", ctx.id).maybeSingle();
  const previousSlug = String(current?.slug ?? "");
  let slug = slugifyCareName(payload.slug || payload.display_name);
  if (!slug) slug = previousSlug || "praticien";
  const { data: clash } = await ctx.db.from("care_profiles").select("expert_id").eq("slug", slug).maybeSingle();
  if (clash && String(clash.expert_id) !== ctx.id) {
    return { ok: false, message: "Ce slug est déjà utilisé." };
  }
  const published = payload.published;
  const displayName = formatPersonName(payload.display_name) || payload.display_name.trim();
  const { error: profileError } = await ctx.db.from("care_profiles").upsert({
    expert_id: ctx.id,
    slug,
    is_care: true,
    published,
    display_name: displayName,
    title: payload.title.trim(),
    tagline: payload.tagline.trim().slice(0, 140),
    headline: payload.headline.trim(),
    bio: payload.bio.trim(),
    approach: payload.approach.trim(),
    avatar_url: payload.avatar_url,
    domains,
    publics: payload.publics.map(String),
    city: payload.city.trim() || null,
    address: payload.address.trim() || null,
    offers_cabinet: payload.offers_cabinet,
    offers_visio: payload.offers_visio,
    languages: payload.languages,
    payment_methods: payload.payment_methods,
    cancellation_hours: Math.max(0, Number(payload.cancellation_hours) || 24),
    updated_at: new Date().toISOString(),
  });
  if (profileError) return { ok: false, message: "Enregistrement du profil impossible." };

  const { data: existingServices } = await ctx.db.from("care_services").select("id").eq("expert_id", ctx.id);
  const keepIds = new Set(services.map((item) => item.id).filter(Boolean));
  const { data: booked } = await ctx.db.from("care_bookings").select("service_id").eq("expert_id", ctx.id);
  const bookedIds = new Set((booked ?? []).map((item) => String(item.service_id)));
  for (const row of existingServices ?? []) {
    const id = String(row.id);
    if (keepIds.has(id)) continue;
    if (bookedIds.has(id)) {
      await ctx.db.from("care_services").update({ active: false }).eq("id", id).eq("expert_id", ctx.id);
    } else {
      await ctx.db.from("care_services").delete().eq("id", id).eq("expert_id", ctx.id);
    }
  }
  for (const item of services) {
    const body = {
      expert_id: ctx.id,
      position: item.position,
      name: item.name.trim(),
      domain: item.domain,
      description: item.description.trim(),
      duration_min: item.duration_min,
      formats: item.formats,
      price_cents: item.price_cents,
      active: item.active,
    };
    const id = item.id?.trim();
    const uuid = id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (uuid) {
      const updated = await ctx.db.from("care_services").update(body).eq("id", id).eq("expert_id", ctx.id).select("id");
      if (!updated.data?.length) await ctx.db.from("care_services").insert(body);
    } else {
      await ctx.db.from("care_services").insert(body);
    }
  }

  await ctx.db.from("care_experiences").delete().eq("expert_id", ctx.id);
  if (payload.experiences.length) {
    const rows = payload.experiences.map((item, index) => ({
      expert_id: ctx.id,
      position: index,
      period_label: item.period_label.trim(),
      role: item.role.trim(),
      organization: item.organization.trim(),
      description: item.description.trim(),
      logo_url: item.logo_url?.trim() || null,
    }));
    await insertParcoursRows(ctx.db, "care_experiences", rows);
  }
  await ctx.db.from("care_trainings").delete().eq("expert_id", ctx.id);
  if (payload.trainings.length) {
    const rows = payload.trainings.map((item, index) => ({
      expert_id: ctx.id,
      position: index,
      year: item.year.trim(),
      title: item.title.trim(),
      organization: item.organization.trim(),
      logo_url: item.logo_url?.trim() || null,
    }));
    await insertParcoursRows(ctx.db, "care_trainings", rows);
  }
  revalidateCarePublicProfile(slug);
  if (previousSlug && previousSlug !== slug) revalidateCarePublicProfile(previousSlug);
  return { ok: true };
}

export async function saveCareAvailability(payload: {
  rules: Array<{ weekday: number; start_time: string; end_time: string; format: string }>;
  exceptions: Array<{ date: string; is_closed: boolean; start_time: string | null; end_time: string | null }>;
}): Promise<Result> {
  const ctx = await actor();
  if (!ctx) return { ok: false, message: "Session expirée." };
  await ctx.db.from("care_availability_rules").delete().eq("expert_id", ctx.id);
  if (payload.rules.length) {
    const { error } = await ctx.db.from("care_availability_rules").insert(
      payload.rules.map((item, index) => ({
        expert_id: ctx.id,
        position: index,
        weekday: item.weekday,
        start_time: item.start_time,
        end_time: item.end_time,
        format: item.format === "cabinet" || item.format === "both" ? item.format : "visio",
      })),
    );
    if (error) return { ok: false, message: "Vérifiez les horaires (fin après début)." };
  }
  await ctx.db.from("care_availability_exceptions").delete().eq("expert_id", ctx.id);
  if (payload.exceptions.length) {
    const { error } = await ctx.db.from("care_availability_exceptions").insert(
      payload.exceptions.map((item, index) => ({
        expert_id: ctx.id,
        position: index,
        date: item.date,
        is_closed: item.is_closed,
        start_time: item.is_closed ? null : item.start_time,
        end_time: item.is_closed ? null : item.end_time,
      })),
    );
    if (error) return { ok: false, message: "Exception invalide." };
  }
  const { data: profile } = await ctx.db.from("care_profiles").select("slug").eq("expert_id", ctx.id).maybeSingle();
  if (profile?.slug) revalidateCarePublicProfile(String(profile.slug));
  if (payload.rules.length) await notifyCareSlotWatches(ctx.db, ctx.id);
  return { ok: true };
}

async function notifyCareSlotWatches(db: NonNullable<ReturnType<typeof getServiceRoleClient>>, expertId: string) {
  const { data, error } = await db.from("care_slot_watches").select("id, email").eq("expert_id", expertId).is("notified_at", null);
  if (error || !data?.length) return;
  const { data: profile } = await db.from("care_profiles").select("slug, display_name").eq("expert_id", expertId).maybeSingle();
  const name = formatPersonName(String(profile?.display_name ?? "")) || "votre praticien";
  const link = `https://byoundcare.fr/praticiens/${profile?.slug ?? ""}`;
  const { sendEmail } = await import("@/lib/email/resend-client");
  const { CARE_FROM } = await import("@/lib/care/booking-emails");
  for (const row of data) {
    const mailed = await sendEmail({
      from: CARE_FROM,
      to: String(row.email),
      skipBcc: true,
      subject: `Des créneaux sont ouverts avec ${name}`,
      html: `<p>Des créneaux viennent de s'ouvrir avec ${name}.</p><p><a href="${link}">Voir la fiche</a></p>`,
      text: `Des créneaux viennent de s'ouvrir avec ${name}. ${link}`,
    });
    if (mailed.success) {
      await db.from("care_slot_watches").update({ notified_at: new Date().toISOString() }).eq("id", row.id);
    }
  }
}

export async function syncCareParcours(input: {
  experiences: Array<{ role: string; company: string; logoUrl?: string; start: string; end: string; current: boolean; missions: string }>;
  trainings: Array<{ year: string; title: string; organization: string; logoUrl?: string }>;
}): Promise<Result> {
  const ctx = await actor();
  if (!ctx) return { ok: false, message: "Session expirée." };
  await ctx.db.from("care_experiences").delete().eq("expert_id", ctx.id);
  const experiences = input.experiences.filter((item) => item.role.trim() || item.company.trim());
  if (experiences.length) {
    const { error } = await insertParcoursRows(
      ctx.db,
      "care_experiences",
      experiences.map((item, index) => ({
        expert_id: ctx.id,
        position: index,
        period_label: formatExperienceDates(item) || item.start.trim(),
        role: item.role.trim() || item.company.trim(),
        organization: item.company.trim(),
        description: item.missions.trim(),
        logo_url: item.logoUrl?.trim() || null,
      })),
    );
    if (error) return { ok: false, message: "Expériences non enregistrées." };
  }
  await ctx.db.from("care_trainings").delete().eq("expert_id", ctx.id);
  const trainings = input.trainings.filter((item) => item.title.trim());
  if (trainings.length) {
    const { error } = await insertParcoursRows(
      ctx.db,
      "care_trainings",
      trainings.map((item, index) => ({
        expert_id: ctx.id,
        position: index,
        year: item.year.trim(),
        title: item.title.trim(),
        organization: item.organization.trim(),
        logo_url: item.logoUrl?.trim() || null,
      })),
    );
    if (error) return { ok: false, message: "Diplômes non enregistrés." };
  }
  const { data: profile } = await ctx.db.from("care_profiles").select("slug").eq("expert_id", ctx.id).maybeSingle();
  if (profile?.slug) revalidateCarePublicProfile(String(profile.slug));
  return { ok: true };
}

export async function updateCareExpertBookingStatus(id: string, status: "cancelled_expert" | "completed"): Promise<Result> {
  const ctx = await actor();
  if (!ctx) return { ok: false, message: "Session expirée." };
  const { data: row } = await ctx.db.from("care_bookings").select("*").eq("id", id).eq("expert_id", ctx.id).maybeSingle();
  if (!row || String(row.status) !== "confirmed") return { ok: false, message: "Rendez-vous introuvable." };
  const { error } = await ctx.db.from("care_bookings").update({ status }).eq("id", id).eq("expert_id", ctx.id);
  if (error) return { ok: false, message: "Mise à jour impossible." };
  if (status === "cancelled_expert") {
    const booking = await loadCareBookingByToken(String(row.id), String(row.access_token ?? ""));
    if (booking) await sendCareCancellationEmails(booking, "expert");
  }
  return { ok: true };
}
