import { parisWallToUtc } from "@/lib/care/available-slots";
import { headerKey, parseCsvRecords, stripHtml } from "@/lib/expert/csv-parse";
import { normalizeImportedPhone, parseFrDate } from "@/lib/expert/care-client-csv";
import type { SlotFormat } from "@/lib/expert/space-model";

const HEADER_FIELDS: Record<string, string> = {
  id: "external_id",
  debut_europe_paris: "starts_at",
  fin_europe_paris: "ends_at",
  duree: "duration",
  status: "status",
  statut: "status",
  motif: "motif",
  note: "note",
  titre: "title",
  description: "description",
  reservation: "format_label",
  id_patient: "patient_ref",
  genre: "gender",
  prenom: "first_name",
  nom: "last_name",
  date_de_naissance: "birth_date",
  email: "email",
  telephone: "phone",
  adresse: "address_line",
  code_postal: "postal_code",
  ville: "city",
  pays: "country",
  anamnese: "anamnesis",
  "1er_rdv": "first_visit",
  premier_rdv: "first_visit",
  lieu: "location",
};

export type AgendaImportStatus = "termine" | "a_venir" | "annule_patient" | "annule_pro" | "absent";

export type CareAgendaCsvRow = {
  line: number;
  externalId: string;
  startsAt: string;
  endsAt: string;
  format: SlotFormat;
  location: string;
  motif: string;
  title: string;
  report: string;
  status: AgendaImportStatus;
  firstVisit: boolean;
  patientRef: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string | null;
  addressLine: string;
  postalCode: string;
  city: string;
  noShow: boolean;
};

export type CareAgendaCsvSkip = { line: number; email: string; reason: string };

function parseStatus(value: string): AgendaImportStatus {
  const key = headerKey(value);
  if (key.includes("absent")) return "absent";
  if (key.includes("annule") && key.includes("pro")) return "annule_pro";
  if (key.includes("annule")) return "annule_patient";
  if (key.includes("venir") || key.includes("confirme") || key.includes("planifie")) return "a_venir";
  return "termine";
}

function parseParisDateTime(value: string): string | null {
  const text = value.trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!match) return parseFrDate(text);
  const ymd = `${match[1]}-${match[2]}-${match[3]}`;
  const hm = `${match[4]}:${match[5]}`;
  return parisWallToUtc(ymd, hm).toISOString();
}

function yes(value: string) {
  const key = headerKey(value);
  return key === "oui" || key === "o" || key === "yes" || key === "1";
}

export function isAgendaCsv(csv: string) {
  const header = parseCsvRecords(csv)[0] ?? [];
  const keys = header.map((cell) => headerKey(cell));
  return keys.includes("debut_europe_paris") || (keys.includes("status") && keys.includes("id_patient") && keys.includes("motif"));
}

const MAX_ROWS = 4000;

export function parseCareAgendaCsv(csv: string): {
  rows: CareAgendaCsvRow[];
  skipped: CareAgendaCsvSkip[];
  error: string | null;
} {
  const records = parseCsvRecords(csv);
  if (!records.length) return { rows: [], skipped: [], error: "Le fichier est vide." };
  const headers = (records[0] ?? []).map((cell) => HEADER_FIELDS[headerKey(cell)] ?? "");
  if (!headers.includes("starts_at") || !headers.includes("ends_at")) {
    return { rows: [], skipped: [], error: "Ce fichier n’est pas un export d’agenda (colonnes Début / Fin manquantes)." };
  }
  const rows: CareAgendaCsvRow[] = [];
  const skipped: CareAgendaCsvSkip[] = [];
  const seen = new Set<string>();
  const body = records.slice(1, MAX_ROWS + 1);
  for (let index = 0; index < body.length; index += 1) {
    const cells = body[index] ?? [];
    const record: Record<string, string> = {};
    headers.forEach((field, cellIndex) => {
      if (!field || record[field]) return;
      record[field] = cells[cellIndex] ?? "";
    });
    const startsAt = parseParisDateTime(record.starts_at ?? "");
    const endsAt = parseParisDateTime(record.ends_at ?? "");
    const firstName = (record.first_name ?? "").trim();
    const lastName = (record.last_name ?? "").trim();
    const email = (record.email ?? "").trim().toLowerCase();
    const line = index + 2;
    if (!startsAt || !endsAt) {
      skipped.push({ line, email, reason: "Date ou heure de rendez-vous manquante." });
      continue;
    }
    if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      skipped.push({ line, email, reason: "L’heure de fin doit être après le début." });
      continue;
    }
    if (!firstName || !lastName) {
      skipped.push({ line, email, reason: "Nom et prénom du patient requis." });
      continue;
    }
    const externalId = (record.external_id ?? "").trim();
    if (externalId && seen.has(externalId)) {
      skipped.push({ line, email, reason: "Doublon dans le fichier." });
      continue;
    }
    if (externalId) seen.add(externalId);
    const formatLabel = headerKey(record.format_label ?? "");
    const status = parseStatus(record.status ?? "");
    const motif = (record.motif ?? "").trim() || (record.title ?? "").trim() || "Consultation";
    const report = [stripHtml(record.description ?? ""), stripHtml(record.note ?? "")].filter(Boolean).join("\n\n");
    rows.push({
      line,
      externalId,
      startsAt,
      endsAt,
      format: formatLabel.includes("ligne") || formatLabel.includes("visio") ? "visio" : "presentiel",
      location: formatLabel.includes("ligne") || formatLabel.includes("visio") ? "Visio" : stripHtml(record.location ?? "") || "Cabinet",
      motif: record.first_visit && yes(record.first_visit) ? "Premier rendez-vous" : motif,
      title: (record.title ?? "").trim(),
      report,
      status,
      firstVisit: yes(record.first_visit ?? ""),
      patientRef: (record.patient_ref ?? "").trim(),
      firstName,
      lastName,
      email,
      phone: normalizeImportedPhone(record.phone ?? ""),
      birthDate: parseFrDate(record.birth_date ?? "")?.slice(0, 10) ?? null,
      addressLine: (record.address_line ?? "").trim(),
      postalCode: (record.postal_code ?? "").trim(),
      city: (record.city ?? "").trim(),
      noShow: status === "absent",
    });
  }
  if (records.length - 1 > MAX_ROWS) {
    skipped.push({ line: MAX_ROWS + 2, email: "", reason: `Seules les ${MAX_ROWS} premières lignes sont lues.` });
  }
  return { rows, skipped, error: null };
}
