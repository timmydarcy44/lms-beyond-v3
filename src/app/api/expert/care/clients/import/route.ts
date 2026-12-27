import { NextRequest, NextResponse } from "next/server";
import { encryptCareClientNotes } from "@/lib/care/client-notes-crypto";
import { CARE_SQL_HINT, missingRelation, requireCareExpert } from "@/lib/expert/care-auth";
import { isAgendaCsv } from "@/lib/expert/care-agenda-csv";
import { csvIdentityKey, parseCareClientCsv, type CareClientCsvRow, type CareClientCsvSkip } from "@/lib/expert/care-client-csv";
import { importCareAgendaCsv } from "@/lib/expert/import-agenda-csv";

function asInsert(expertId: string, row: CareClientCsvRow, encryptNotes: boolean) {
  let notes: string | null = row.notes.trim() || null;
  if (notes && encryptNotes) notes = encryptCareClientNotes(notes);
  return {
    expert_id: expertId,
    first_name: row.first_name.trim(),
    last_name: row.last_name.trim(),
    email: row.email,
    phone: row.phone.trim() || null,
    address_line: row.address_line.trim() || null,
    postal_code: row.postal_code.trim() || null,
    city: row.city.trim() || null,
    follow_up: row.follow_up,
    child_one_first_name: row.child_one_first_name.trim() || null,
    child_one_last_name: row.child_one_last_name.trim() || null,
    child_two_first_name: row.child_two_first_name.trim() || null,
    child_two_last_name: row.child_two_last_name.trim() || null,
    notes,
    client_kind: row.client_kind,
    external_ref: row.external_ref || null,
    gender: row.gender,
    birth_date: row.birth_date,
    email_2: row.email_2 || null,
    phone_2: row.phone_2 || null,
    country: row.country || null,
    provenance: row.provenance || null,
    communication: row.communication || null,
    last_reason: row.last_reason || null,
    last_place: row.last_place || null,
    appointments_done: row.appointments_done,
    appointments_upcoming: row.appointments_upcoming,
    cancellations_pro: row.cancellations_pro,
    cancellations_patient: row.cancellations_patient,
    last_appointment_at: row.last_appointment_at,
    next_appointment_at: row.next_appointment_at,
    waitlisted: row.waitlisted,
    care_started_at: row.care_started_at,
    archived_at: row.archived_at,
    blacklisted_at: row.blacklisted_at,
    no_show_count: row.no_show_count,
    cabinet_profile: row.cabinet_profile,
  };
}

function asBasicInsert(expertId: string, row: CareClientCsvRow, encryptNotes: boolean) {
  const full = asInsert(expertId, row, encryptNotes);
  return {
    expert_id: full.expert_id,
    first_name: full.first_name,
    last_name: full.last_name,
    email: full.email,
    phone: full.phone,
    address_line: full.address_line,
    postal_code: full.postal_code,
    city: full.city,
    follow_up: full.follow_up,
    notes: full.notes,
  };
}

export const maxDuration = 120;

async function readCsvBody(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    if (file && typeof file === "object" && "text" in file) return await (file as File).text();
    const field = form.get("csv");
    return typeof field === "string" ? field : "";
  }
  if (contentType.includes("text/csv") || contentType.includes("text/plain")) {
    return await req.text();
  }
  const body = (await req.json().catch(() => null)) as { csv?: string } | null;
  return typeof body?.csv === "string" ? body.csv : "";
}

export async function POST(req: NextRequest) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const csv = await readCsvBody(req);
  if (isAgendaCsv(csv)) {
    const result = await importCareAgendaCsv(gate.db, gate.expertId, csv);
    if (result.error && result.imported === 0) {
      return NextResponse.json({ error: result.error, skipped: result.skipped, kind: "agenda" }, { status: 400 });
    }
    return NextResponse.json({
      kind: "agenda",
      imported: result.imported,
      skipped: result.skipped,
      error: result.error,
    });
  }
  const parsed = parseCareClientCsv(csv);
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (!parsed.rows.length && !parsed.skipped.length) {
    return NextResponse.json({ error: "Aucune ligne à importer." }, { status: 400 });
  }

  const existing = await gate.db
    .from("expert_care_clients")
    .select("id,email,first_name,last_name,external_ref,birth_date")
    .eq("expert_id", gate.expertId);
  if (existing.error) {
    return NextResponse.json({ error: missingRelation(existing.error) ? CARE_SQL_HINT : existing.error.message }, { status: 500 });
  }
  const known = new Set(
    (existing.data ?? []).map((row) =>
      csvIdentityKey({
        external_ref: String(row.external_ref ?? ""),
        first_name: String(row.first_name ?? ""),
        last_name: String(row.last_name ?? ""),
        email: String(row.email ?? "").trim().toLowerCase(),
        birth_date: row.birth_date ? String(row.birth_date).slice(0, 10) : null,
      }),
    ),
  );
  const skipped: CareClientCsvSkip[] = [...parsed.skipped];
  const fresh = parsed.rows.filter((row) => {
    const key = csvIdentityKey(row);
    if (!known.has(key)) return true;
    skipped.push({ line: row.line, email: row.email, reason: "Déjà dans le CRM." });
    return false;
  });

  if (!fresh.length) return NextResponse.json({ imported: 0, skipped });

  let encryptNotes = true;
  try {
    encryptCareClientNotes("ping");
  } catch {
    encryptNotes = false;
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Chiffrement des notes indisponible." }, { status: 500 });
    }
  }

  let imported = 0;
  const chunkSize = 40;
  let useFull = true;
  for (let offset = 0; offset < fresh.length; offset += chunkSize) {
    const slice = fresh.slice(offset, offset + chunkSize);
    const payload = slice.map((row) => (useFull ? asInsert(gate.expertId, row, encryptNotes) : asBasicInsert(gate.expertId, row, encryptNotes)));
    const inserted = await gate.db.from("expert_care_clients").insert(payload).select("id");
    if (inserted.error && useFull) {
      useFull = false;
      const fallback = await gate.db
        .from("expert_care_clients")
        .insert(slice.map((row) => asBasicInsert(gate.expertId, row, encryptNotes)))
        .select("id");
      if (fallback.error) {
        return NextResponse.json(
          { error: missingRelation(fallback.error) ? CARE_SQL_HINT : fallback.error.message, imported, skipped },
          { status: 500 },
        );
      }
      imported += fallback.data?.length ?? slice.length;
      continue;
    }
    if (inserted.error) {
      return NextResponse.json(
        { error: missingRelation(inserted.error) ? CARE_SQL_HINT : inserted.error.message, imported, skipped },
        { status: 500 },
      );
    }
    imported += inserted.data?.length ?? slice.length;
  }
  return NextResponse.json({ imported, skipped });
}
