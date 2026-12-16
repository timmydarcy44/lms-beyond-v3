import { isJeromePicotEmail, JEROME_PICOT_BCC_EMAIL } from "@/lib/auth/jerome-picot";

export const WELCOME_MIN_MS = 4800;
export const WELCOME_SLOW_MS = 7000;
export const WELCOME_EXIT_MS = 900;
export const LAST_SPACE_COOKIE = "byound_last_space";

export const WELCOME_SPACE_HREFS = [
  "/super",
  "/dashboard/entreprise",
  "/dashboard/salarie",
  "/dashboard/apprenant",
  "/dashboard/tuteur",
  "/dashboard/formateur",
  "/dashboard/expert",
  "/dashboard/praticien",
  "/dashboard/ecole",
  "/dashboard/patient",
  "/dashboard/club",
  "/dashboard/partenaire",
  "/dashboard/student/learning",
] as const;

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function welcomeDayStorageKey(userId: string) {
  return `byound-welcome-day:${userId}`;
}

export function welcomeEverStorageKey(userId: string) {
  return `byound-welcome-ever:${userId}`;
}

export function parisTodayKey(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function hasShownWelcomeToday(userId: string, today: string, storage: StorageLike): boolean {
  try {
    return storage.getItem(welcomeDayStorageKey(userId)) === today;
  } catch {
    return false;
  }
}

export function markWelcomeShown(userId: string, today: string, storage: StorageLike) {
  try {
    storage.setItem(welcomeDayStorageKey(userId), today);
    storage.setItem(welcomeEverStorageKey(userId), "1");
  } catch {
    /* private mode */
  }
}

export function hasWelcomeEver(userId: string, storage: StorageLike): boolean {
  try {
    return storage.getItem(welcomeEverStorageKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function sanitizeSpaceHref(raw: string | null | undefined): string | null {
  const value = String(raw ?? "").trim().split("?")[0];
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://")) return null;
  if (value === "/dashboard") return "/dashboard";
  for (const href of WELCOME_SPACE_HREFS) {
    if (value === href || value.startsWith(`${href}/`)) return href;
  }
  if (value === "/dashboard/apprenant/profil-comportemental") return "/dashboard/apprenant";
  return null;
}

/** Chemin interne utilisable comme secours de redirection (jamais une URL externe). */
export function safeInternalPath(raw: string | null | undefined): string | null {
  const value = String(raw ?? "").trim().split("?")[0];
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://")) return null;
  if (value.startsWith("/login") || value.startsWith("/auth/")) return null;
  return value;
}

export function lastSpaceFromCookieHeader(cookieHeader: string | null | undefined): string | null {
  const match = String(cookieHeader ?? "").match(/(?:^|; )byound_last_space=([^;]*)/);
  if (!match?.[1]) return null;
  try {
    return sanitizeSpaceHref(decodeURIComponent(match[1]));
  } catch {
    return sanitizeSpaceHref(match[1]);
  }
}

export function pickLastOrPrimarySpace(spaces: string[], lastHref: string | null, primary: string | null): string | null {
  if (lastHref && spaces.includes(lastHref)) return lastHref;
  if (primary && spaces.includes(primary)) return primary;
  return spaces[0] ?? primary;
}

export function welcomeFirstName(input: {
  profileFirstName?: string | null;
  metadataFirstName?: string | null;
  metadataGivenName?: string | null;
  metadataPrenom?: string | null;
}): string | null {
  for (const raw of [
    input.profileFirstName,
    input.metadataFirstName,
    input.metadataPrenom,
    input.metadataGivenName,
  ]) {
    const value = String(raw ?? "").trim().split(/\s+/)[0] ?? "";
    if (!value) continue;
    if (["apprenant", "learner", "user", "utilisateur"].includes(value.toLowerCase())) continue;
    const titled =
      value === value.toUpperCase() && value.length > 1
        ? value.charAt(0) + value.slice(1).toLowerCase()
        : value.charAt(0).toUpperCase() + value.slice(1);
    return titled;
  }
  return null;
}

export function welcomeInitials(firstName: string | null, lastName: string | null): string {
  const first = String(firstName ?? "").trim();
  const last = String(lastName ?? "").trim();
  if (first && last) return `${first[0]}${last[0]}`.toUpperCase();
  if (first.length >= 2) return first.slice(0, 2).toUpperCase();
  if (first) return first[0].toUpperCase();
  return "B";
}

export function parisHour(now = new Date()) {
  const hour = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "numeric",
    hourCycle: "h23",
  })
    .formatToParts(now)
    .find((part) => part.type === "hour")?.value;
  return Number(hour);
}

export function welcomeMomentMessage(now = new Date()) {
  const hour = parisHour(now);
  if (hour >= 5 && hour < 12) return "Belle journée.";
  if (hour < 18) return "Bon après-midi.";
  if (hour < 22) return "Bonne soirée.";
  return "Bonne nuit.";
}

export function welcomeHeadline(returning: boolean, firstName: string | null): string {
  if (firstName) return `Bonjour ${firstName}`;
  return returning ? "Bon retour" : "Bienvenue";
}

export const BYOUND_WELCOME_LOGO_URL = "/brand/logo-byound-blanc.png";

const TIMMY_WELCOME_EMAILS = new Set(["timmydarcy44@gmail.com", "timmy.darcy@byound.fr"]);
const JESSICA_WELCOME_EMAILS = new Set(["contentin.cabinet@gmail.com", "jessica.contentin@byound.fr"]);

export function isByoundCoreStaffEmail(email: string | null | undefined): boolean {
  const value = email?.trim().toLowerCase() ?? "";
  if (!value) return false;
  if (TIMMY_WELCOME_EMAILS.has(value) || JESSICA_WELCOME_EMAILS.has(value)) return true;
  if (isJeromePicotEmail(value) || value === JEROME_PICOT_BCC_EMAIL.toLowerCase()) return true;
  return false;
}

export function welcomeUsesOrgLogo(input: {
  email?: string | null;
  destination: string;
  isStaff?: boolean;
}): boolean {
  if (input.isStaff || isByoundCoreStaffEmail(input.email)) return false;
  const href = String(input.destination ?? "");
  if (
    href.startsWith("/super") ||
    href.startsWith("/dashboard/apprenant") ||
    href.startsWith("/dashboard/student") ||
    href.startsWith("/dashboard/ecole") ||
    href.startsWith("/dashboard/tuteur")
  ) {
    return false;
  }
  return href.startsWith("/dashboard/entreprise") || href.startsWith("/dashboard/salarie");
}

export function welcomeLogoUrl(input: {
  email?: string | null;
  destination: string;
  isStaff?: boolean;
  orgLogoUrl?: string | null;
}): string {
  const org = String(input.orgLogoUrl ?? "").trim();
  if (welcomeUsesOrgLogo(input) && org) return org;
  return BYOUND_WELCOME_LOGO_URL;
}

/** Aperçus visuels — pas une session réelle. */
export const WELCOME_PREVIEW_INOLYA = {
  key: "inolya",
  firstName: "Stéphanie",
  initials: "SP",
  spaceLabel: "Espace entreprise · INOLYA",
  orgLogoUrl:
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/avatars/org-logos/c66a6460-fd37-4f42-9e93-4a00a82dca0f/1797422003732.png",
} as const;

export const WELCOME_PREVIEW_TIMMY = {
  key: "timmy",
  firstName: "Timmy",
  initials: "TD",
  spaceLabel: "Byound Control",
  orgLogoUrl: BYOUND_WELCOME_LOGO_URL,
} as const;

export const WELCOME_PREVIEW_APPRENANT = {
  key: "apprenant",
  firstName: "Inès",
  initials: "IS",
  spaceLabel: "Espace apprenant · Byound",
  orgLogoUrl: BYOUND_WELCOME_LOGO_URL,
} as const;

export function welcomeSpaceLabel(href: string, companyName: string | null): string {
  const company = String(companyName ?? "").trim() || "Byound";
  if (href.startsWith("/super")) return "Byound Control";
  if (href.startsWith("/dashboard/salarie")) return `Espace salarié · ${company}`;
  if (href.startsWith("/dashboard/entreprise")) return `Espace entreprise · ${company}`;
  if (href.startsWith("/dashboard/tuteur")) return "Espace tuteur · Byound";
  if (href.startsWith("/dashboard/apprenant")) return "Espace apprenant · Byound";
  if (href.startsWith("/dashboard/formateur")) return "Espace formateur · Byound";
  if (href.startsWith("/dashboard/expert")) return "Espace expert · Byound";
  if (href.startsWith("/dashboard/praticien")) return "Espace praticien · Byound";
  if (href.startsWith("/dashboard/ecole")) return "Espace école · Byound";
  if (href.startsWith("/dashboard/patient")) return "Espace patient · Byound Care";
  if (href.startsWith("/dashboard/club")) return "Espace club · Byound";
  if (href.startsWith("/dashboard/partenaire")) return "Espace partenaire · Byound";
  if (href.startsWith("/dashboard/student")) return "Espace apprenant · Byound";
  return "Byound";
}

export function safeWelcomeNext(raw: string | null | undefined): string | null {
  return sanitizeSpaceHref(raw);
}

export function lastSpaceCookie(href: string) {
  return `${LAST_SPACE_COOKIE}=${encodeURIComponent(href)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
