export const CFA_SPECIALIZATIONS = [
  { value: "product_builder", label: "Product Builder", group: "NTC · Business & Sales" },
  { value: "ai_business", label: "AI Business", group: "NTC · Business & Sales" },
  { value: "sport_business", label: "Business Sport", group: "NTC · Business & Sales" },
  { value: "real_estate", label: "Real Estate", group: "NTC · Business & Sales" },
  { value: "retail_experience", label: "Retail Experience", group: "MEM · Retail & Luxury" },
  { value: "merchandising", label: "Merchandising", group: "MEM · Retail & Luxury" },
  { value: "luxury_premium", label: "Luxury & Premium", group: "MEM · Retail & Luxury" },
  { value: "sport_retail", label: "Sport Retail", group: "MEM · Retail & Luxury" },
  { value: "ai_management", label: "AI Management", group: "REM · Management" },
  { value: "business_performance", label: "Business Performance", group: "REM · Management" },
  { value: "transition_innovation", label: "Transition & Innovation", group: "REM · Management" },
  { value: "growth_acquisition", label: "Growth & Acquisition", group: "RDC · Business Development" },
  { value: "entrepreneurship", label: "Entrepreneurship", group: "RDC · Business Development" },
  { value: "international_business", label: "International Business", group: "RDC · Business Development" },
  { value: "strategic_partnerships", label: "Strategic Partnerships", group: "RDC · Business Development" },
  { value: "rpms_medico_social", label: "Pilotage médico-social", group: "RPMS · Médico-social" },
  { value: "sama_medico_social", label: "Secrétariat médico-social", group: "SAMA · Médico-social" },
] as const;

export type CfaSpecialization = (typeof CFA_SPECIALIZATIONS)[number]["value"];

export type CfaPrivateFile = {
  path: string;
  original_name?: string;
  mime_type?: string;
  size_bytes?: number;
  uploaded_at?: string;
  signed_url?: string | null;
  review_status?: "received" | "validated" | "refused" | null;
  review_note?: string | null;
  bucket?: string;
};

export const CFA_DOCUMENT_SLOTS = [
  { kind: "cv", label: "CV", detail: "Un ou plusieurs fichiers" },
  { kind: "identity", label: "Pièce d’identité", detail: "CNI ou passeport, recto verso" },
  { kind: "transcript", label: "Relevé de notes", detail: "Un fichier par relevé" },
  { kind: "attestation", label: "Attestation de réussite", detail: "Si le diplôme n’est pas encore édité" },
  { kind: "diploma", label: "Diplôme", detail: "Un fichier par diplôme" },
  { kind: "social_security", label: "Attestation de droits / carte Vitale", detail: "Sécurité sociale" },
] as const;

export type CfaDocumentKind = (typeof CFA_DOCUMENT_SLOTS)[number]["kind"];

export function listPrivateFiles(
  files: Record<string, CfaPrivateFile | CfaPrivateFile[] | null | undefined> | null | undefined,
  kind: string,
): CfaPrivateFile[] {
  const raw = files?.[kind];
  if (Array.isArray(raw)) {
    return raw.filter((item): item is CfaPrivateFile => Boolean(item && item.path));
  }
  if (raw && typeof raw === "object" && raw.path) return [raw];
  return [];
}

export const CFA_APPLICATION_STATUSES = [
  "prospect",
  "brochure",
  "profile",
  "challenge",
  "dossier",
  "interview",
  "review",
  "administrative",
  "admitted",
  "contract",
  "rejected",
] as const;

export type CfaApplicationStatus = (typeof CFA_APPLICATION_STATUSES)[number];

/** Libellés bruts DB. L’UI Admissions utilise admissionStatusLabel (regroupements). */
export const CFA_STATUS_LABELS: Record<CfaApplicationStatus, string> = {
  prospect: "Futur candidat",
  brochure: "Fiche cursus",
  profile: "Candidature",
  challenge: "Candidature",
  dossier: "Candidature",
  interview: "Entretien",
  review: "À relire",
  administrative: "Dossier administratif",
  admitted: "Admis",
  contract: "Admis",
  rejected: "Non retenu",
};

export const CFA_CHALLENGE_QUESTIONS = [
  {
    id: "first_clients",
    eyebrow: "Curiosité business",
    question:
      "Une entreprise fictive lance un nouveau produit demain. Comment trouveriez-vous ses 10 premiers clients ?",
  },
  {
    id: "improve_offer",
    eyebrow: "Raisonnement",
    question:
      "Un produit plaît beaucoup mais se vend peu. Quelles seraient les trois premières choses que vous chercheriez à comprendre ?",
  },
  {
    id: "ai_use",
    eyebrow: "Projection",
    question:
      "Si vous aviez une IA comme collègue commercial pendant une journée, que lui demanderiez-vous de faire ?",
  },
  {
    id: "motivation",
    eyebrow: "Motivation",
    question:
      "Quel projet aimeriez-vous être capable de construire dans deux ans grâce à Byound ?",
  },
] as const;

export type CfaApplication = {
  id: string;
  resume_token?: string;
  status: CfaApplicationStatus;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  age: number | null;
  education_level: string | null;
  specialization: CfaSpecialization;
  challenge_answers: Record<string, string>;
  /** Challenge v2 (questions versionnées + médias). */
  challenge_v2?: {
    responses?: Array<Record<string, unknown>>;
    hiddenBySpecializationChange?: Record<string, unknown>;
  } | null;
  /** Parcours structuré v2. */
  parcours?: Record<string, unknown> | null;
  prerequisites_flag?: string | null;
  jury_scores?: Record<string, unknown> | null;
  challenge_completed_at: string | null;
  school_background: string | null;
  experiences: string | null;
  cv_path: string | null;
  cv_url?: string | null;
  motivation_text: string | null;
  motivation_media_url: string | null;
  motivation_media_signed_url?: string | null;
  alternance_status: "company_found" | "searching" | null;
  interview_notes?: string | null;
  interview_at?: string | null;
  interview_realized_at?: string | null;
  interview_accommodation_needed?: boolean;
  accessibility?: {
    needsAccommodation: boolean | null;
    needsDetail: string | null;
    rqth: string | null;
  } | null;
  birth_date?: string | null;
  share_with_companies?: boolean | null;
  share_with_companies_at?: string | null;
  admission_decision_notes?: string | null;
  cerfa_data?: Record<string, string> | null;
  administrative_documents?: Record<string, string> | null;
  administrative_document_urls?: Record<string, string> | null;
  private_files?: Record<string, CfaPrivateFile | CfaPrivateFile[]> | null;
  administrative_documents_submitted_at?: string | null;
  registration_fee_session_id?: string | null;
  registration_fee_paid_at?: string | null;
  admitted_at?: string | null;
  financing_path: "alternance" | "byound_start" | null;
  career_center_activated_at: string | null;
  created_at: string;
  updated_at: string;
  profile_id?: string | null;
  origin?: "direct" | "existing_account" | null;
  /** Canal d’acquisition (JPO, Site web, SEA, SEO…). */
  lead_source?: string | null;
  prospect_status?: "new" | "to_call" | "called" | "not_interested" | null;
  source_family?: "web" | "human" | null;
  source_channel?: string | null;
  source_detail?: string | null;
  prescriber_type?: string | null;
  prescriber_org?: string | null;
  prescriber_contact?: string | null;
  brochure_id?: string | null;
  formation_id?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  referrer?: string | null;
  created_by?: string | null;
  created_by_label?: string | null;
  created_by_initials?: string | null;
  contact_consent?: boolean | null;
  contact_consent_at?: string | null;
  first_touch?: string | null;
  last_touch?: string | null;
  follow_up_at?: string | null;
  is_test?: boolean | null;
  promoted_from_prospect?: boolean;
  placement?: {
    companyId: string;
    companyName: string;
    status: "pending" | "active";
  } | null;
};

export function getCfaSpecializationLabel(value: string): string {
  return CFA_SPECIALIZATIONS.find((item) => item.value === value)?.label ?? value;
}

/** Libellé formation côté admissions / tuteur : « NTC AI Business ». */
export function getCfaSpecializationFullLabel(value: string): string {
  const item = CFA_SPECIALIZATIONS.find((entry) => entry.value === value);
  if (!item) return value;
  const prefix = item.group.split("·")[0]?.trim() || "CFA";
  return `${prefix} ${item.label}`;
}

export type CfaProgramDownload = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  specialization: string;
  created_at: string;
};
