import { CARE_DOMAINS, type CareDomain } from "@/lib/care/domains";
import type { CareSessionFormat } from "@/lib/care/available-slots";
import type { CareProfile, CareService } from "@/lib/care/types";

export type CareExperience = {
  id: string;
  position: number;
  period_label: string;
  role: string;
  organization: string;
  description: string;
  logo_url: string | null;
};

export type CareTraining = {
  id: string;
  position: number;
  year: string;
  title: string;
  organization: string;
  logo_url: string | null;
};

export type CareExpertBadge = {
  badge_id: string;
  name: string;
  image_url: string | null;
  verification_url: string;
  awarded_at: string | null;
  issuer: string;
};

export type CarePublicProfile = CareProfile & {
  services: CareService[];
  experiences: CareExperience[];
  trainings: CareTraining[];
  badges: CareExpertBadge[];
  extra_domains?: string[];
};

export function hasCareText(value: string | null | undefined) {
  return Boolean(value?.replace(/\s+/g, " ").trim());
}

export function hasCarePublicText(value: string | null | undefined) {
  return hasCareText(value) && !isCarePlaceholderText(value);
}

export function containsCareExampleText(value: string | null | undefined) {
  return /\[[^\]]+\]/.test(value?.replace(/\s+/g, " ").trim() ?? "");
}

export function isCarePlaceholderText(value: string | null | undefined) {
  const text = value?.replace(/\s+/g, " ").trim() ?? "";
  if (!text) return true;
  if (containsCareExampleText(text)) return true;
  if (/^(lorem|ipsum|todo|tbd|xxx+|placeholder)$/i.test(text)) return true;
  return false;
}

export function careDomainLabel(id: CareDomain | string) {
  const label = CARE_DOMAINS.find((item) => item.id === id)?.label ?? String(id ?? "").trim();
  return label || null;
}

export function formatCareDuration(minutes: number) {
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} h`;
  if (minutes > 60) return `${Math.floor(minutes / 60)} h ${minutes % 60}`;
  return `${minutes} min`;
}

export function formatCareFormats(formats: CareSessionFormat[]) {
  return formats.map((item) => (item === "cabinet" ? "Cabinet" : "Visio")).join(" · ");
}

export const CARE_PAYMENT_OPTIONS = [
  { id: "card", label: "Carte" },
  { id: "cheque", label: "Chèque" },
  { id: "cash", label: "Espèce" },
] as const;

export const CARE_PAYMENT_IDS = CARE_PAYMENT_OPTIONS.map((item) => item.id);

export const CARE_PAYMENT_LABELS: Record<string, string> = {
  card: "Carte",
  cheque: "Chèque",
  cash: "Espèce",
  on_site: "Espèce",
  wallet: "Carte",
};

export function normalizeCarePayments(raw: string[] | null | undefined) {
  const aliases: Record<string, (typeof CARE_PAYMENT_IDS)[number]> = {
    card: "card",
    carte: "card",
    cheque: "cheque",
    chèque: "cheque",
    check: "cheque",
    cash: "cash",
    espece: "cash",
    espèces: "cash",
    on_site: "cash",
    wallet: "card",
  };
  const next: string[] = [];
  for (const value of raw ?? []) {
    const key = String(value ?? "").trim().toLowerCase();
    const id = aliases[key];
    if (id && !next.includes(id)) next.push(id);
  }
  return next;
}

export const CARE_LANGUAGE_LABELS: Record<string, string> = {
  fr: "Français",
  en: "English",
};
