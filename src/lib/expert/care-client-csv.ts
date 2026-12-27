import { parseFollowUp, type CareFollowUp } from "@/lib/expert/care-client-fields";
import type { ClientKind } from "@/lib/care/client-fiche-model";

export const CARE_CLIENT_CSV_TEMPLATE =
  "prenom,nom,email,telephone,adresse,code_postal,ville,suivi,prenom_enfant,nom_enfant,prenom_second_enfant,nom_second_enfant,notes\n";

const HEADER_FIELDS: Record<string, string> = {
  prenom: "first_name",
  first_name: "first_name",
  nom: "last_name",
  last_name: "last_name",
  email: "email",
  adresse_e_mail: "email",
  e_mail: "email",
  mail: "email",
  email_2: "email_2",
  telephone: "phone",
  tel: "phone",
  phone: "phone",
  numero_de_telephone: "phone",
  telephone_2: "phone_2",
  adresse: "address_line",
  adresse_postale: "address_line",
  address_line: "address_line",
  code_postal: "postal_code",
  cp: "postal_code",
  postal_code: "postal_code",
  ville: "city",
  city: "city",
  pays: "country",
  country: "country",
  suivi: "follow_up",
  follow_up: "follow_up",
  prenom_enfant: "child_one_first_name",
  prenom_de_l_enfant: "child_one_first_name",
  child_one_first_name: "child_one_first_name",
  nom_enfant: "child_one_last_name",
  nom_de_l_enfant: "child_one_last_name",
  child_one_last_name: "child_one_last_name",
  prenom_second_enfant: "child_two_first_name",
  prenom_enfant_2: "child_two_first_name",
  child_two_first_name: "child_two_first_name",
  nom_second_enfant: "child_two_last_name",
  nom_enfant_2: "child_two_last_name",
  child_two_last_name: "child_two_last_name",
  notes: "notes",
  note: "notes",
  id: "external_ref",
  genre: "gender",
  date_de_naissance: "birth_date",
  anamnese: "anamnesis",
  communication: "communication",
  provenance: "provenance",
  commentaire_provenance: "provenance_comment",
  nombre_de_rdv_passes: "appointments_done",
  date_dernier_rdv: "last_appointment_at",
  nombre_de_rdv_futurs: "appointments_upcoming",
  date_prochain_rdv: "next_appointment_at",
  annulation_pro: "cancellations_pro",
  annulation_patient: "cancellations_patient",
  absent: "no_show_count",
  dernier_lieu: "last_place",
  dernier_motif: "last_reason",
  liste_d_attente: "waitlisted",
  date_de_prise_en_charge: "care_started_at",
  archive_le: "archived_at",
  blackliste_le: "blacklisted_at",
};

export type CareClientCsvRow = {
  line: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address_line: string;
  postal_code: string;
  city: string;
  follow_up: CareFollowUp;
  child_one_first_name: string;
  child_one_last_name: string;
  child_two_first_name: string;
  child_two_last_name: string;
  notes: string;
  external_ref: string;
  gender: string | null;
  birth_date: string | null;
  email_2: string;
  phone_2: string;
  country: string;
  provenance: string;
  communication: string;
  last_reason: string;
  last_place: string;
  appointments_done: number;
  appointments_upcoming: number;
  cancellations_pro: number;
  cancellations_patient: number;
  last_appointment_at: string | null;
  next_appointment_at: string | null;
  waitlisted: boolean;
  care_started_at: string | null;
  archived_at: string | null;
  blacklisted_at: string | null;
  no_show_count: number;
  client_kind: ClientKind;
  cabinet_profile: Record<string, string>;
};

export type CareClientCsvSkip = { line: number; email: string; reason: string };

export function headerKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function followUpFromCsv(value: string): CareFollowUp {
  const key = headerKey(value);
  if (!key || key === "self" || key.includes("client")) return "self";
  if (key === "two_children" || key.includes("deux_enfant")) return "two_children";
  if (key === "one_child" || key === "enfant" || key.includes("un_enfant")) return "one_child";
  return parseFollowUp(value);
}

function splitCsvLine(line: string, delimiter: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"';
          index += 1;
        } else quoted = false;
      } else current += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      cells.push(current.trim());
      current = "";
    } else current += char;
  }
  cells.push(current.trim());
  return cells;
}

function delimiterOf(headerLine: string) {
  const semicolons = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;
  return semicolons > commas ? ";" : ",";
}

export function normalizeImportedPhone(value: string) {
  let digits = value.trim().replace(/^'+/, "").replace(/[\s.]/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) digits = `+${digits.slice(2)}`;
  if (digits.startsWith("+33")) digits = `0${digits.slice(3)}`;
  else if (/^33\d{9}$/.test(digits)) digits = `0${digits.slice(2)}`;
  return digits;
}

export function parseFrDate(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (!match) return null;
  const [, day, month, year, hour, minute] = match;
  const isoDate = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  if (hour != null && minute != null) {
    return `${isoDate}T${hour.padStart(2, "0")}:${minute}:00`;
  }
  return isoDate;
}

function parseCount(value: string) {
  const n = Number(String(value ?? "").replace(",", ".").trim());
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function parseGender(value: string): string | null {
  const key = headerKey(value);
  if (key === "f" || key === "femme" || key === "female") return "f";
  if (key === "m" || key === "homme" || key === "male") return "m";
  if (key === "o" || key === "autre" || key === "other") return "o";
  return null;
}

export function ageFromBirthDate(iso: string | null | undefined, now = new Date()) {
  if (!iso) return null;
  const date = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  let age = now.getFullYear() - date.getFullYear();
  const month = now.getMonth() - date.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < date.getDate())) age -= 1;
  return age;
}

export function genderLabel(value: string | null | undefined) {
  if (value === "f") return "Femme";
  if (value === "m") return "Homme";
  if (value === "o") return "Autre";
  return null;
}

function composeNotes(record: Record<string, string>) {
  const blocks: string[] = [];
  if (record.anamnesis?.trim()) blocks.push(`Anamnèse\n${record.anamnesis.trim()}`);
  if (record.notes?.trim()) blocks.push(record.notes.trim());
  if (record.provenance_comment?.trim()) blocks.push(`Provenance : ${record.provenance_comment.trim()}`);
  return blocks.join("\n\n");
}

function importIssue(row: Pick<CareClientCsvRow, "first_name" | "last_name" | "email" | "phone">) {
  if (!row.first_name.trim()) return "Prénom du client requis";
  if (!row.last_name.trim()) return "Nom du client requis";
  if (!row.email.includes("@") && !row.phone.trim()) return "E-mail ou téléphone requis";
  return null;
}

export function csvIdentityKey(row: Pick<CareClientCsvRow, "external_ref" | "first_name" | "last_name" | "email" | "birth_date">) {
  if (row.external_ref) return `ref:${row.external_ref}`;
  return `p:${headerKey(row.last_name)}|${headerKey(row.first_name)}|${row.email}|${row.birth_date ?? ""}`;
}

const MAX_ROWS = 2000;

export function parseCareClientCsv(csv: string): { rows: CareClientCsvRow[]; skipped: CareClientCsvSkip[]; error: string | null } {
  const text = csv.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!text) return { rows: [], skipped: [], error: "Le fichier est vide." };
  const lines = text.split("\n").filter((line) => line.trim());
  const delimiter = delimiterOf(lines[0] ?? "");
  const rawHeaders = splitCsvLine(lines[0] ?? "", delimiter);
  const headers = rawHeaders.map((cell) => HEADER_FIELDS[headerKey(cell)] ?? "");
  if (!headers.includes("first_name") || !headers.includes("last_name")) {
    return { rows: [], skipped: [], error: "La première ligne doit nommer les colonnes, avec au moins nom et prénom." };
  }
  const rows: CareClientCsvRow[] = [];
  const skipped: CareClientCsvSkip[] = [];
  const seen = new Set<string>();
  const limit = Math.min(lines.length - 1, MAX_ROWS);
  for (let index = 1; index <= limit; index += 1) {
    const cells = splitCsvLine(lines[index], delimiter);
    const record: Record<string, string> = {};
    headers.forEach((field, cellIndex) => {
      if (!field) return;
      const value = cells[cellIndex] ?? "";
      if (!record[field]) record[field] = value;
    });
    const email = (record.email || record.email_2 || "").trim().toLowerCase();
    const birthDate = parseFrDate(record.birth_date ?? "");
    const birthDay = birthDate ? birthDate.slice(0, 10) : null;
    const age = ageFromBirthDate(birthDay);
    const followUp = followUpFromCsv(record.follow_up ?? "");
    const row: CareClientCsvRow = {
      line: index + 1,
      first_name: (record.first_name ?? "").trim(),
      last_name: (record.last_name ?? "").trim(),
      email,
      phone: normalizeImportedPhone(record.phone ?? ""),
      address_line: (record.address_line ?? "").trim(),
      postal_code: (record.postal_code ?? "").trim(),
      city: (record.city ?? "").trim(),
      follow_up: followUp,
      child_one_first_name: followUp === "self" ? "" : record.child_one_first_name ?? "",
      child_one_last_name: followUp === "self" ? "" : record.child_one_last_name ?? "",
      child_two_first_name: followUp === "two_children" ? record.child_two_first_name ?? "" : "",
      child_two_last_name: followUp === "two_children" ? record.child_two_last_name ?? "" : "",
      notes: composeNotes(record),
      external_ref: (record.external_ref ?? "").trim(),
      gender: parseGender(record.gender ?? ""),
      birth_date: birthDay,
      email_2: (record.email_2 ?? "").trim().toLowerCase(),
      phone_2: normalizeImportedPhone(record.phone_2 ?? ""),
      country: (record.country ?? "").trim().toUpperCase(),
      provenance: (record.provenance ?? "").trim(),
      communication: (record.communication ?? "").trim(),
      last_reason: (record.last_reason ?? "").trim(),
      last_place: (record.last_place ?? "").trim(),
      appointments_done: parseCount(record.appointments_done ?? ""),
      appointments_upcoming: parseCount(record.appointments_upcoming ?? ""),
      cancellations_pro: parseCount(record.cancellations_pro ?? ""),
      cancellations_patient: parseCount(record.cancellations_patient ?? ""),
      last_appointment_at: parseFrDate(record.last_appointment_at ?? ""),
      next_appointment_at: parseFrDate(record.next_appointment_at ?? ""),
      waitlisted: Boolean((record.waitlisted ?? "").trim()) && headerKey(record.waitlisted ?? "") !== "0" && headerKey(record.waitlisted ?? "") !== "non",
      care_started_at: parseFrDate(record.care_started_at ?? "")?.slice(0, 10) ?? null,
      archived_at: parseFrDate(record.archived_at ?? ""),
      blacklisted_at: parseFrDate(record.blacklisted_at ?? ""),
      no_show_count: parseCount(record.no_show_count ?? ""),
      client_kind: age != null && age < 18 ? "enfant" : "adulte",
      cabinet_profile: {
        provenance: record.provenance ?? "",
        communication: record.communication ?? "",
        last_reason: record.last_reason ?? "",
        last_place: record.last_place ?? "",
      },
    };
    const invalid = importIssue(row);
    if (invalid) {
      skipped.push({ line: row.line, email: row.email, reason: invalid });
      continue;
    }
    const key = csvIdentityKey(row);
    if (seen.has(key)) {
      skipped.push({ line: row.line, email: row.email, reason: "Doublon dans le fichier." });
      continue;
    }
    seen.add(key);
    rows.push(row);
  }
  if (lines.length - 1 > MAX_ROWS) {
    skipped.push({ line: MAX_ROWS + 2, email: "", reason: `Seules les ${MAX_ROWS} premières lignes sont lues.` });
  }
  return { rows, skipped, error: null };
}
