import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  InvoiceAttendee,
  InvoiceBank,
  InvoiceHtmlInput,
  InvoiceSubrogation,
} from "@/lib/billing/invoice-html";
import { formatInvoiceDateFr } from "@/lib/billing/invoice-html";
import type { DossierDocContext } from "@/lib/formation-documents/context";

function slotHoursHours(startsAt: string | null, endsAt: string | null): number | null {
  if (!startsAt || !endsAt) return null;
  const ms = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return Math.round((ms / 3_600_000) * 2) / 2;
}

function sirenLabel(raw: string | null | undefined): string | null {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 14) return d.slice(0, 9).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
  if (d.length !== 9) return null;
  return d.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
}

export async function loadInvoiceSheetExtras(
  service: SupabaseClient,
  ctx: DossierDocContext,
  ofRow: Record<string, unknown> | null,
): Promise<Pick<
  InvoiceHtmlInput,
  "bank" | "attendees" | "conventionLabel" | "subrogation" | "billedToOpcoName"
>> {
  const bank: InvoiceBank = {
    iban: ofRow?.iban ? String(ofRow.iban).trim() || null : null,
    bic: ofRow?.bic ? String(ofRow.bic).trim() || null : null,
    holder: ofRow?.bank_account_holder
      ? String(ofRow.bank_account_holder).trim() || null
      : null,
  };

  const ref = `BYB-${ctx.dossier.id.slice(0, 8).toUpperCase()}`;
  let conventionLabel: string | null = `n° ${ref}`;
  const { data: conventionDoc } = await service
    .from("formation_documents")
    .select("signed_at")
    .eq("dossier_id", ctx.dossier.id)
    .eq("kind", "convention")
    .maybeSingle();
  if (conventionDoc?.signed_at) {
    conventionLabel = `n° ${ref} du ${formatInvoiceDateFr(new Date(String(conventionDoc.signed_at)))}`;
  }

  const attendees: InvoiceAttendee[] = [];
  const sessionId = ctx.session?.id ?? ctx.dossier.session_id;
  if (ctx.participants.length && sessionId) {
    const { data: slots } = await service
      .from("formation_slots")
      .select("id, starts_at, ends_at")
      .eq("session_id", sessionId);
    const slotRows = slots ?? [];
    const hoursById = new Map(
      slotRows.map((s) => [
        String(s.id),
        slotHoursHours(
          s.starts_at ? String(s.starts_at) : null,
          s.ends_at ? String(s.ends_at) : null,
        ),
      ]),
    );
    const allTimed = slotRows.length > 0 && [...hoursById.values()].every((h) => h != null && h > 0);
    const plannedTotal = allTimed
      ? [...hoursById.values()].reduce((s, h) => s + (h ?? 0), 0)
      : null;
    const slotIds = slotRows.map((s) => String(s.id));
    const { data: sigs } =
      slotIds.length > 0
        ? await service
            .from("attendance_signatures")
            .select("slot_id, profile_id, status")
            .in("slot_id", slotIds)
            .in("status", ["ok", "a_verifier"])
        : { data: [] as Array<{ slot_id: string; profile_id: string; status: string }> };

    for (const p of ctx.participants) {
      if (!p.name.trim()) continue;
      let realized: number | null = null;
      if (allTimed && plannedTotal != null) {
        const attended = new Set(
          (sigs ?? [])
            .filter((s) => String(s.profile_id) === p.profile_id)
            .map((s) => String(s.slot_id)),
        );
        realized = 0;
        for (const [id, h] of hoursById) {
          if (attended.has(id)) realized += h ?? 0;
        }
      }
      attendees.push({
        name: p.name,
        plannedHours: plannedTotal,
        realizedHours: realized,
      });
    }
  } else {
    for (const p of ctx.participants) {
      if (!p.name.trim()) continue;
      attendees.push({ name: p.name, plannedHours: null, realizedHours: null });
    }
  }

  const isOpco =
    ctx.dossier.funding_type === "opco" ||
    String(ctx.dossier.funding_type || "").toLowerCase().includes("opco");
  const opcoName = String(ctx.organization.opco_name || "").trim() || null;
  let subrogation: InvoiceSubrogation | null = null;
  if (isOpco && ctx.organization.name) {
    subrogation = {
      entreprise: ctx.organization.name,
      siren: sirenLabel(ctx.organization.siren || ctx.organization.siret),
      dossier: null,
    };
  }

  return {
    bank,
    attendees,
    conventionLabel,
    subrogation,
    billedToOpcoName: isOpco ? opcoName : null,
  };
}
