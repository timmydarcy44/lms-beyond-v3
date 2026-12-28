import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { resolvePreviewCareExpertId } from "@/lib/control/praticien-preview";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { hasActiveCare, loadExpertPoleState } from "@/lib/expert/poles";
import { getServiceRoleClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());
}

export function careWriteError(message: string | null | undefined) {
  const raw = String(message ?? "").trim();
  if (/did not match the expected pattern|invalid input syntax for type uuid|22P02/i.test(raw)) {
    return "Enregistrement impossible : identifiant invalide. Rechargez la page puis réessayez.";
  }
  if (/foreign key|care_profiles/i.test(raw)) {
    return "Votre fiche praticien n’est pas encore prête. Enregistrez votre profil, puis réessayez.";
  }
  if (/care_domain|invalid input value for enum/i.test(raw)) {
    return "Cette prestation n’a pas pu être classée. Réessayez.";
  }
  return raw || "Enregistrement impossible";
}

export function missingRelation(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  return /does not exist|could not find the table|schema cache/i.test(error.message ?? "");
}

export async function requireCareExpert(): Promise<
  | { ok: true; expertId: string; db: SupabaseClient }
  | { ok: false; response: NextResponse }
> {
  const session = await getSession();
  if (!session?.id) {
    return { ok: false, response: NextResponse.json({ error: "Connexion requise" }, { status: 401 }) };
  }
  const db = getServiceRoleClient();
  if (!db) {
    return { ok: false, response: NextResponse.json({ error: "Service indisponible" }, { status: 500 }) };
  }
  const previewExpertId = await resolvePreviewCareExpertId(session.id);
  let expertRes = previewExpertId
    ? await db.from("experts").select("id,is_care_expert").eq("id", previewExpertId).maybeSingle()
    : await db.from("experts").select("id,is_care_expert").eq("id", session.id).maybeSingle();
  if (!expertRes.data && !previewExpertId && session.email) {
    expertRes = await db.from("experts").select("id,is_care_expert").ilike("email", session.email).maybeSingle();
  }
  const expertId = String(expertRes.data?.id ?? previewExpertId ?? session.id);
  const poles = await loadExpertPoleState();
  const allowed =
    Boolean(previewExpertId) ||
    isJadeDemoEmail(session.email) ||
    hasActiveCare(poles.memberships) ||
    Boolean(expertRes.data?.is_care_expert);
  if (!allowed) {
    return { ok: false, response: NextResponse.json({ error: "Réservé aux experts Byound Care" }, { status: 403 }) };
  }
  if (!isUuid(expertId)) {
    return { ok: false, response: NextResponse.json({ error: "Compte praticien incomplet. Reconnectez-vous." }, { status: 400 }) };
  }
  return { ok: true, expertId, db };
}

export async function resolveCareExpertId(sessionId: string, email?: string | null) {
  const previewExpertId = await resolvePreviewCareExpertId(sessionId);
  if (previewExpertId && isUuid(previewExpertId)) return previewExpertId;
  const db = getServiceRoleClient();
  if (!db) return isUuid(sessionId) ? sessionId : null;
  let row = await db.from("experts").select("id").eq("id", sessionId).maybeSingle();
  if (!row.data && email) {
    row = await db.from("experts").select("id").ilike("email", email).maybeSingle();
  }
  const expertId = String(row.data?.id ?? sessionId);
  return isUuid(expertId) ? expertId : null;
}

export const CARE_SQL_HINT =
  "Tables Care absentes — collez supabase/migrations/20261027140000_expert_care_crm.sql dans le SQL Editor Supabase.";
