export type ExpertDocumentMeta = {
  id: string;
  name: string;
  category: string;
  url: string;
  mime_type?: string | null;
  size?: number | null;
  uploaded_at: string;
  version?: number | null;
  status?: "to_sign" | "signed" | "deposited" | null;
  expires_at?: string | null;
  pages?: number | null;
  folder?: "contrat" | "cv" | "attestation" | "facture" | "modele" | "autre" | null;
};

export type EdgeRegistrationMeta = {
  primary_domain: string | null;
  secondary_domains: string[];
  domains: string[];
  audiences: string[];
  years_experience: string | null;
  geographic_zones: string[];
  languages: string[];
  availabilities: string[];
  photo_url: string | null;
  linkedin_url: string | null;
  bio_long?: string | null;
  website_url?: string | null;
  daily_rate?: number | null;
  documents?: ExpertDocumentMeta[];
  visibility?: Partial<Record<"titre" | "specialites" | "regions" | "formats" | "tarif" | "photo" | "bio", "public" | "private">>;
  agenda_format?: "visio" | "presentiel" | "both" | null;
  notice_hours?: number | null;
  session_duration_min?: number | null;
  buffer_min?: number | null;
  care_session_price_cents?: number | null;
  care_prestations?: Array<{ id: string; label: string; cents: number | null }>;
  legal_name?: string | null;
  siret?: string | null;
  legal_address?: string | null;
  legal_phone?: string | null;
  legal_email?: string | null;
  vat_liable?: boolean | null;
  care_custom_domains?: string[];
  payment_methods?: string[];
};

const META_TYPE = "edge_registration_meta";

export function parseRegistrationMeta(references: unknown): EdgeRegistrationMeta | null {
  if (!Array.isArray(references)) return null;
  const raw = references.find(
    (item) => typeof item === "object" && item && (item as { _type?: string })._type === META_TYPE,
  ) as Record<string, unknown> | undefined;
  if (!raw) return null;

  const asStrings = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];

  return {
    primary_domain: typeof raw.primary_domain === "string" ? raw.primary_domain : null,
    secondary_domains: asStrings(raw.secondary_domains),
    domains: asStrings(raw.domains),
    audiences: asStrings(raw.audiences),
    years_experience: typeof raw.years_experience === "string" ? raw.years_experience : null,
    geographic_zones: asStrings(raw.geographic_zones),
    languages: asStrings(raw.languages),
    availabilities: asStrings(raw.availabilities),
    photo_url: typeof raw.photo_url === "string" ? raw.photo_url : null,
    linkedin_url: typeof raw.linkedin_url === "string" ? raw.linkedin_url : null,
    bio_long: typeof raw.bio_long === "string" ? raw.bio_long : null,
    website_url: typeof raw.website_url === "string" ? raw.website_url : null,
    daily_rate: typeof raw.daily_rate === "number" ? raw.daily_rate : null,
    visibility: raw.visibility && typeof raw.visibility === "object" ? (raw.visibility as EdgeRegistrationMeta["visibility"]) : undefined,
    agenda_format:
      raw.agenda_format === "presentiel" || raw.agenda_format === "visio" || raw.agenda_format === "both" ? raw.agenda_format : null,
    notice_hours: typeof raw.notice_hours === "number" ? raw.notice_hours : null,
    session_duration_min: typeof raw.session_duration_min === "number" ? raw.session_duration_min : null,
    buffer_min: typeof raw.buffer_min === "number" ? raw.buffer_min : null,
    care_session_price_cents:
      typeof raw.care_session_price_cents === "number" && Number.isFinite(raw.care_session_price_cents)
        ? Math.max(0, Math.round(raw.care_session_price_cents))
        : null,
    care_prestations: Array.isArray(raw.care_prestations)
      ? raw.care_prestations
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const row = item as Record<string, unknown>;
            const id = typeof row.id === "string" ? row.id.trim() : "";
            const label = typeof row.label === "string" ? row.label.trim() : "";
            if (!id || !label) return null;
            const cents =
              row.cents == null
                ? null
                : typeof row.cents === "number" && Number.isFinite(row.cents)
                  ? Math.max(0, Math.round(row.cents))
                  : null;
            return { id, label, cents };
          })
          .filter((item): item is { id: string; label: string; cents: number | null } => Boolean(item))
      : [],
    legal_name: typeof raw.legal_name === "string" && raw.legal_name.trim() ? raw.legal_name.trim() : null,
    siret: typeof raw.siret === "string" && raw.siret.trim() ? raw.siret.replace(/\s+/g, "") : null,
    legal_address: typeof raw.legal_address === "string" && raw.legal_address.trim() ? raw.legal_address.trim() : null,
    legal_phone: typeof raw.legal_phone === "string" && raw.legal_phone.trim() ? raw.legal_phone.trim() : null,
    legal_email: typeof raw.legal_email === "string" && raw.legal_email.trim() ? raw.legal_email.trim() : null,
    vat_liable: typeof raw.vat_liable === "boolean" ? raw.vat_liable : null,
    care_custom_domains: asStrings(raw.care_custom_domains),
    payment_methods: asStrings(raw.payment_methods),
    documents: Array.isArray(raw.documents)
      ? (raw.documents as ExpertDocumentMeta[]).filter((d) => d && typeof d.id === "string")
      : [],
  };
}

export function computeProfileCompletion(fields: {
  firstName?: string;
  lastName?: string;
  headline?: string;
  bio?: string;
  avatarUrl?: string;
  specialties?: string[];
  formats?: string[];
  domains?: string[];
  zones?: string[];
  languages?: string[];
}): number {
  const checks = [
    Boolean(fields.firstName?.trim() && fields.lastName?.trim()),
    Boolean(fields.headline?.trim()),
    Boolean(fields.bio?.trim()),
    Boolean(fields.avatarUrl?.trim()),
    (fields.specialties?.length ?? 0) > 0 || (fields.domains?.length ?? 0) > 0,
    (fields.formats?.length ?? 0) > 0,
    (fields.zones?.length ?? 0) > 0,
    (fields.languages?.length ?? 0) > 0,
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}

export function mergeRegistrationMeta(
  references: unknown,
  patch: Partial<EdgeRegistrationMeta>,
): unknown[] {
  const list = Array.isArray(references) ? [...references] : [];
  const idx = list.findIndex(
    (item) => typeof item === "object" && item && (item as { _type?: string })._type === META_TYPE,
  );
  const current = idx >= 0 ? (list[idx] as Record<string, unknown>) : { _type: META_TYPE };
  const next = { ...current, ...patch, _type: META_TYPE };
  if (idx >= 0) list[idx] = next;
  else list.unshift(next);
  return list;
}

export function stripRegistrationMeta(references: unknown): unknown[] {
  if (!Array.isArray(references)) return [];
  return references.filter(
    (item) => !(typeof item === "object" && item && (item as { _type?: string })._type === META_TYPE),
  );
}
