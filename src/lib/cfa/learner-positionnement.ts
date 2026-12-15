import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveCursusPositionnement } from "@/lib/cfa/resolve-cursus-positionnement";

export type LearnerPositionnement = {
  status: "done" | "todo" | "none";
  href: string | null;
  title: string;
};

function missingTable(message: string | undefined) {
  return /cfa_positionnement_attempts|schema cache|does not exist/i.test(message ?? "");
}

/** Trouve ou crée le test de positionnement du cursus rattaché à l’apprenant. */
export async function resolveLearnerPositionnement(
  db: SupabaseClient,
  profileId: string,
  email?: string | null,
): Promise<LearnerPositionnement> {
  const none: LearnerPositionnement = { status: "none", href: null, title: "" };
  let query = db
    .from("cfa_applications")
    .select("id, profile_id, email, cerfa_data, created_at")
    .order("created_at", { ascending: false })
    .limit(1);
  const mail = String(email ?? "").trim().toLowerCase();
  query = mail
    ? query.or(`profile_id.eq.${profileId},email.eq.${mail}`)
    : query.eq("profile_id", profileId);
  const app = await query.maybeSingle();
  if (app.error || !app.data) return none;

  const attempts = await db
    .from("cfa_positionnement_attempts")
    .select("id, status, access_token, titre, completed_at")
    .eq("application_id", (app.data as { id: string }).id)
    .order("created_at", { ascending: false });
  if (attempts.error && missingTable(attempts.error.message)) return none;
  const rows = attempts.data ?? [];
  const completed = rows.find((row) => String((row as { status?: string }).status) === "completed");
  if (completed) {
    return {
      status: "done",
      href: `/positionnement/${String((completed as { access_token?: string }).access_token ?? "")}`,
      title: String((completed as { titre?: string }).titre ?? "Test de positionnement"),
    };
  }
  const pending = rows.find((row) => String((row as { status?: string }).status) !== "completed");
  if (pending && (pending as { access_token?: string }).access_token) {
    return {
      status: "todo",
      href: `/positionnement/${String((pending as { access_token: string }).access_token)}`,
      title: String((pending as { titre?: string }).titre ?? "Test de positionnement"),
    };
  }

  const resolved = await resolveCursusPositionnement(db, app.data as { cerfa_data?: Record<string, unknown> | null });
  if (!resolved.ok) return none;
  const token = randomBytes(24).toString("hex");
  const inserted = await db
    .from("cfa_positionnement_attempts")
    .insert({
      application_id: (app.data as { id: string }).id,
      profile_id: profileId,
      curriculum_id: resolved.curriculumId,
      titre: resolved.title,
      access_token: token,
      status: "pending",
      questions: resolved.questions,
      sent_at: new Date().toISOString(),
    })
    .select("id")
    .maybeSingle();
  if (inserted.error) return none;
  return { status: "todo", href: `/positionnement/${token}`, title: resolved.title };
}
