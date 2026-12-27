import type { SupabaseClient } from "@supabase/supabase-js";
import { headerKey } from "@/lib/expert/csv-parse";
import { parseCareAgendaCsv, type CareAgendaCsvRow, type CareAgendaCsvSkip } from "@/lib/expert/care-agenda-csv";
import { encodeSlotRule, slotImportIdFromRule } from "@/lib/expert/space-model";

function personKey(first: string, last: string, email: string, birth: string | null) {
  return `${headerKey(last)}|${headerKey(first)}|${email.trim().toLowerCase()}|${birth ?? ""}`;
}

function nameEmailKey(first: string, last: string, email: string) {
  return `${headerKey(last)}|${headerKey(first)}|${email.trim().toLowerCase()}`;
}

function nameBirthKey(first: string, last: string, birth: string | null) {
  if (!birth) return "";
  return `${headerKey(last)}|${headerKey(first)}|${birth}`;
}

export async function importCareAgendaCsv(db: SupabaseClient, expertId: string, csv: string) {
  const parsed = parseCareAgendaCsv(csv);
  if (parsed.error) return { error: parsed.error, imported: 0, skipped: parsed.skipped };
  if (!parsed.rows.length && !parsed.skipped.length) {
    return { error: "Aucune ligne à importer.", imported: 0, skipped: [] as CareAgendaCsvSkip[] };
  }

  const existingSlots = await db.from("expert_slots").select("id,recurrence_rule").eq("expert_id", expertId);
  const knownImports = new Set(
    ((existingSlots.data ?? []) as Array<{ recurrence_rule?: string | null }>)
      .map((row) => slotImportIdFromRule(row.recurrence_rule))
      .filter(Boolean),
  );

  const existingClients = await db
    .from("expert_care_clients")
    .select("id,first_name,last_name,email,birth_date,external_ref,phone")
    .eq("expert_id", expertId);
  type ClientRow = { id: string; first_name: string; last_name: string; email: string; birth_date?: string | null; external_ref?: string | null; phone?: string | null };
  const clients = ((existingClients.data ?? []) as ClientRow[]).map((row) => ({
    id: String(row.id),
    first: String(row.first_name ?? ""),
    last: String(row.last_name ?? ""),
    email: String(row.email ?? "").trim().toLowerCase(),
    birth: row.birth_date ? String(row.birth_date).slice(0, 10) : null,
    ref: String(row.external_ref ?? ""),
    phone: String(row.phone ?? ""),
  }));
  const byPerson = new Map(clients.map((row) => [personKey(row.first, row.last, row.email, row.birth), row.id]));
  const byNameEmail = new Map(clients.map((row) => [nameEmailKey(row.first, row.last, row.email), row.id]));
  const byNameBirth = new Map(
    clients
      .map((row) => [nameBirthKey(row.first, row.last, row.birth), row.id] as const)
      .filter((entry) => entry[0]),
  );

  const skipped: CareAgendaCsvSkip[] = [...parsed.skipped];
  const fresh: CareAgendaCsvRow[] = [];
  for (const row of parsed.rows) {
    if (row.externalId && knownImports.has(row.externalId)) {
      skipped.push({ line: row.line, email: row.email, reason: "Rendez-vous déjà importé." });
      continue;
    }
    fresh.push(row);
  }
  if (!fresh.length) return { error: null, imported: 0, skipped };

  async function ensureClient(row: CareAgendaCsvRow): Promise<string | null> {
    const found =
      byPerson.get(personKey(row.firstName, row.lastName, row.email, row.birthDate)) ||
      (row.email ? byNameEmail.get(nameEmailKey(row.firstName, row.lastName, row.email)) : null) ||
      (row.birthDate ? byNameBirth.get(nameBirthKey(row.firstName, row.lastName, row.birthDate)) : null);
    if (found) return found;
    const payload = {
      expert_id: expertId,
      first_name: row.firstName,
      last_name: row.lastName,
      email: row.email,
      phone: row.phone || null,
      address_line: row.addressLine || null,
      postal_code: row.postalCode || null,
      city: row.city || null,
      external_ref: row.patientRef || null,
      birth_date: row.birthDate,
      notes: null as string | null,
    };
    const inserted = await db.from("expert_care_clients").insert(payload).select("id").maybeSingle();
    if (inserted.error || !inserted.data?.id) {
      const basic = await db
        .from("expert_care_clients")
        .insert({
          expert_id: expertId,
          first_name: row.firstName,
          last_name: row.lastName,
          email: row.email,
          phone: row.phone || null,
        })
        .select("id")
        .maybeSingle();
      if (basic.error || !basic.data?.id) return null;
      const id = String(basic.data.id);
      byPerson.set(personKey(row.firstName, row.lastName, row.email, row.birthDate), id);
      byNameEmail.set(nameEmailKey(row.firstName, row.lastName, row.email), id);
      const birthKey = nameBirthKey(row.firstName, row.lastName, row.birthDate);
      if (birthKey) byNameBirth.set(birthKey, id);
      return id;
    }
    const id = String(inserted.data.id);
    byPerson.set(personKey(row.firstName, row.lastName, row.email, row.birthDate), id);
    byNameEmail.set(nameEmailKey(row.firstName, row.lastName, row.email), id);
    const birthKey = nameBirthKey(row.firstName, row.lastName, row.birthDate);
    if (birthKey) byNameBirth.set(birthKey, id);
    return id;
  }

  const pendingReports = new Map<string, { clientId: string; startsAt: string; report: string; noShow: boolean }>();
  const slots: Array<Record<string, unknown>> = [];
  for (const row of fresh) {
    const clientId = await ensureClient(row);
    if (!clientId) {
      skipped.push({ line: row.line, email: row.email, reason: "Fiche patient impossible à créer." });
      continue;
    }
    const label = `${row.firstName} ${row.lastName}`.trim();
    const importId = row.externalId || `${row.startsAt}|${clientId}`;
    slots.push({
      expert_id: expertId,
      starts_at: row.startsAt,
      ends_at: row.endsAt,
      format: row.format,
      location: row.location,
      mission_id: null,
      recurrence_rule: encodeSlotRule("rendez_vous", false, clientId, label, {
        importId,
        status: row.status,
        motif: row.motif,
      }),
    });
    if (row.report || row.noShow) {
      pendingReports.set(importId, { clientId, startsAt: row.startsAt, report: row.report, noShow: row.noShow });
    }
  }

  let imported = 0;
  const reports: Array<{ expert_id: string; client_id: string; source_id: string; starts_at: string; report: string; no_show: boolean }> = [];
  const chunkSize = 80;
  for (let offset = 0; offset < slots.length; offset += chunkSize) {
    const slice = slots.slice(offset, offset + chunkSize);
    const inserted = await db.from("expert_slots").insert(slice).select("id,recurrence_rule");
    if (inserted.error) {
      return {
        error: inserted.error.message,
        imported,
        skipped,
      };
    }
    imported += inserted.data?.length ?? slice.length;
    for (const slot of inserted.data ?? []) {
      const importId = slotImportIdFromRule(slot.recurrence_rule);
      const pending = importId ? pendingReports.get(importId) : null;
      if (!pending) continue;
      reports.push({
        expert_id: expertId,
        client_id: pending.clientId,
        source_id: String(slot.id),
        starts_at: pending.startsAt,
        report: pending.report,
        no_show: pending.noShow,
      });
    }
  }

  if (reports.length) {
    for (let offset = 0; offset < reports.length; offset += chunkSize) {
      const slice = reports.slice(offset, offset + chunkSize);
      await db.from("expert_care_session_reports").upsert(slice, { onConflict: "expert_id,source_id" });
    }
  }

  return { error: null, imported, skipped };
}
