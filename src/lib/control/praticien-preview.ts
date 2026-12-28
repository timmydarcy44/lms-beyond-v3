import { cookies } from "next/headers";
import { isUserSuperAdmin } from "@/lib/auth/super-admin";
import {
  PRATICIEN_PREVIEW_COOKIE,
  PRATICIEN_PREVIEW_RETURN_COOKIE,
} from "@/lib/control/constants";
import { impersonationCookieOptions } from "@/lib/control/session";
import {
  impersonationSecret,
  signPraticienPreviewToken,
  verifyPraticienPreviewToken,
  type PraticienPreviewToken,
} from "@/lib/control/token";

export type PraticienPreviewContext = PraticienPreviewToken & { expired: boolean };

const PREVIEW_MS = 8 * 60 * 60 * 1000;

export async function readPraticienPreviewContext(): Promise<PraticienPreviewContext | null> {
  const jar = await cookies();
  const token = await verifyPraticienPreviewToken(
    jar.get(PRATICIEN_PREVIEW_COOKIE)?.value,
    impersonationSecret(),
  );
  if (!token) return null;
  return { ...token, expired: Date.now() >= token.exp };
}

export async function resolvePreviewCareExpertId(sessionUserId: string): Promise<string | null> {
  const preview = await readPraticienPreviewContext();
  if (!preview || preview.expired) return null;
  if (preview.staffId !== sessionUserId) return null;
  if (!(await isUserSuperAdmin(sessionUserId))) return null;
  return preview.expertId;
}

export async function buildPraticienPreviewCookie(params: {
  staffId: string;
  expertId: string;
  expertName: string;
  expertEmail: string | null;
}) {
  const secret = impersonationSecret();
  if (!secret) return null;
  const now = Date.now();
  const token = await signPraticienPreviewToken(
    {
      sid: crypto.randomUUID(),
      staffId: params.staffId,
      expertId: params.expertId,
      expertName: params.expertName,
      expertEmail: params.expertEmail,
      exp: now + PREVIEW_MS,
    },
    secret,
  );
  return {
    token,
    options: impersonationCookieOptions(Math.max(60, Math.round(PREVIEW_MS / 1000))),
  };
}

export function safePraticienPreviewReturnTo(raw: string | null | undefined): string | null {
  const value = String(raw ?? "").trim();
  if (!value.startsWith("/super/") || value.includes("//") || value.includes("\\")) return null;
  return value.slice(0, 240);
}

const PREVIEW_HREFS = [
  "/dashboard/praticien",
  "/dashboard/praticien/agenda",
  "/dashboard/praticien/disponibilites",
  "/dashboard/praticien/rendez-vous",
  "/dashboard/praticien/prestations",
  "/dashboard/praticien/facturation",
  "/dashboard/praticien/dossiers",
  "/dashboard/praticien/profil",
  "/dashboard/praticien/revenus",
  "/dashboard/praticien/tests",
  "/dashboard/praticien/parametres",
];

export function safePraticienPreviewHref(raw: string | null | undefined) {
  const value = String(raw ?? "").trim().split("?")[0] ?? "";
  if (PREVIEW_HREFS.some((path) => value === path || value.startsWith(`${path}/`))) return value;
  return "/dashboard/praticien/agenda";
}

export async function readPraticienPreviewReturnTo(): Promise<string | null> {
  const jar = await cookies();
  return safePraticienPreviewReturnTo(jar.get(PRATICIEN_PREVIEW_RETURN_COOKIE)?.value);
}

export { PRATICIEN_PREVIEW_COOKIE, PRATICIEN_PREVIEW_RETURN_COOKIE };
