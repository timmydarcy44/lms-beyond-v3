import { NextRequest, NextResponse } from "next/server";
import { encryptPulseHistory } from "@/lib/pulse/crypto";
import { pulseTeamId } from "@/lib/pulse/access";
import { signPulseBundle, verifyPulseBundle, verifyPulseToken } from "@/lib/pulse/mail-token";
import { isPulseScore, rotatingQuestionForMonth, type PulseFixedKey } from "@/lib/pulse/questions";
import { isPulseWindowOpen, pulseMondayOf, pulseWindowState } from "@/lib/pulse/week";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const KEYS: PulseFixedKey[] = ["mood", "energy", "workload", "support", "recognition"];

function score(url: URL, key: string) {
  const raw = url.searchParams.get(key);
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return isPulseScore(n) ? n : null;
}

function htmlPage(title: string, body: string) {
  return new NextResponse(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${title}</title></head>
<body style="margin:0;background:#0B1020;color:#F4F5F7;font-family:Manrope,Helvetica,sans-serif">
  <main style="max-width:560px;margin:0 auto;padding:32px 20px">${body}</main>
</body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const token = url.searchParams.get("token") || "";
  const sig = url.searchParams.get("sig") || "";
  const db = getServiceRoleClient();
  if (!db || !token) return htmlPage("Pulse", "<p>Lien invalide.</p>");

  const { data } = await db.from("pulse_mail_tokens").select("*").eq("token", token).maybeSingle();
  const row = data as { user_id?: string; week?: string; used_at?: string | null; expires_at?: string } | null;
  if (!row?.user_id || new Date(row.expires_at) < new Date()) {
    return htmlPage("Pulse", "<p>Ce lien a expiré. Vous pourrez répondre lundi prochain dans votre espace Byound.</p>");
  }

  const answers: Partial<Record<PulseFixedKey, number>> = {};
  for (const key of KEYS) {
    const value = score(url, key);
    if (value != null) answers[key] = value;
  }
  const rotating = score(url, "rotating");

  const tokenOk = verifyPulseToken(token, sig);
  const bundleOk = verifyPulseBundle({ token, signature: sig, ...answers, rotating: rotating ?? undefined });
  if (!tokenOk && !bundleOk) {
    return htmlPage("Pulse", "<p>Lien non reconnu.</p>");
  }

  const complete = KEYS.every((key) => answers[key] != null);
  if (!complete) {
    return continuePage(request, token, answers, rotating);
  }

  if (row.used_at) {
    return htmlPage("Pulse", "<p>Merci, vos réponses de la semaine sont déjà enregistrées. À lundi prochain.</p>");
  }

  const { data: profile } = await db
    .from("profiles")
    .select("id, company_id, department, is_test, email")
    .eq("id", row.user_id)
    .maybeSingle();
  const orgId = String((profile as { company_id?: string | null } | null)?.company_id ?? "");
  const isTest = (profile as { is_test?: boolean } | null)?.is_test === true;
  if (!orgId) return htmlPage("Pulse", "<p>Compte sans organisation.</p>");

  const { data: settings } = await db.from("pulse_settings").select("*").eq("org_id", orgId).maybeSingle();
  if (!settings?.enabled || !settings.cse_confirmed) {
    return htmlPage("Pulse", "<p>Pulse n’est pas encore ouvert pour votre organisation.</p>");
  }
  if (!isPulseWindowOpen() && !isTest) {
    return htmlPage("Pulse", "<p>La fenêtre Pulse est fermée (lundi–vendredi). À lundi prochain.</p>");
  }

  const week = isTest ? String(row.week) : pulseMondayOf();
  const { data: already } = await db
    .from("pulse_participation")
    .select("user_id")
    .eq("user_id", row.user_id)
    .eq("week", week)
    .maybeSingle();
  if (already) {
    await db.from("pulse_mail_tokens").update({ used_at: new Date().toISOString() }).eq("token", token);
    return htmlPage("Pulse", "<p>Merci, vos réponses de la semaine sont déjà enregistrées. À lundi prochain.</p>");
  }

  const department = (profile as { department?: string | null } | null)?.department ?? null;
  const teamId = pulseTeamId(orgId, department);
  const rotatingMeta = rotatingQuestionForMonth(pulseWindowState().year, pulseWindowState().monthIndex0);

  const { error: partErr } = await db.from("pulse_participation").insert({
    user_id: row.user_id,
    org_id: orgId,
    week,
  });
  if (partErr) {
    return htmlPage("Pulse", "<p>Merci, vos réponses de la semaine sont déjà enregistrées. À lundi prochain.</p>");
  }
  if (teamId && department) {
    await db.from("pulse_teams").upsert({ team_id: teamId, org_id: orgId, label: department });
  }
  await db.from("pulse_inbox").insert({
    org_id: orgId,
    team_id: teamId,
    week,
    q_mood: answers.mood,
    q_energy: answers.energy,
    q_workload: answers.workload,
    q_support: answers.support,
    q_recognition: answers.recognition,
    q_rotating_key: rotating != null ? rotatingMeta.key : null,
    q_rotating_value: rotating,
  });
  await db.from("pulse_mail_tokens").update({ used_at: new Date().toISOString() }).eq("token", token);
  try {
    const ciphertext = encryptPulseHistory(row.user_id, {
      week,
      ...answers,
      rotatingKey: rotating != null ? rotatingMeta.key : null,
      rotatingValue: rotating,
      via: "email",
    });
    await db.from("pulse_private_history").upsert({ user_id: row.user_id, week, ciphertext });
  } catch {
    /* historique privé best-effort */
  }

  return htmlPage(
    "Merci",
    `<p style="font-size:28px;font-weight:800;margin:0 0 8px">Merci, à lundi prochain</p>
     <p style="color:#9AA3C7">Vos réponses sont anonymes. Votre entreprise ne voit qu’une moyenne d’équipe.</p>`,
  );
}

function continuePage(
  request: NextRequest,
  token: string,
  answers: Partial<Record<PulseFixedKey, number>>,
  rotating: number | null,
) {
  const origin = request.nextUrl.origin;
  const missing = KEYS.filter((key) => answers[key] == null);
  const done = KEYS.length - missing.length;
  const questions: Array<{ key: string; prompt: string; low: string; high: string }> = [
    { key: "mood", prompt: "Dans l’ensemble, votre semaine ?", low: "Difficile", high: "Très bien" },
    { key: "energy", prompt: "Votre énergie au travail ?", low: "À plat", high: "Pleine forme" },
    { key: "workload", prompt: "Votre charge de travail ?", low: "Trop lourde", high: "Bien dosée" },
    { key: "support", prompt: "Pouvez-vous compter sur votre équipe ?", low: "Pas du tout", high: "Tout à fait" },
    { key: "recognition", prompt: "Votre travail est-il reconnu ?", low: "Pas du tout", high: "Tout à fait" },
  ];
  const next = questions.find((q) => missing.includes(q.key as PulseFixedKey)) ?? questions[0];
  const buttons = [1, 2, 3, 4, 5]
    .map((n) => {
      const nextAnswers = { ...answers, [next.key]: n, rotating: rotating ?? undefined };
      const sig = signPulseBundle({ token, ...nextAnswers });
      const params = new URLSearchParams({ token, sig });
      for (const key of KEYS) {
        const v = nextAnswers[key as PulseFixedKey];
        if (v != null) params.set(key, String(v));
      }
      if (rotating != null) params.set("rotating", String(rotating));
      if (next.key !== "rotating") params.set(next.key, String(n));
      return `<a href="${origin}/api/pulse/mail-answer?${params.toString()}" style="display:inline-flex;width:44px;height:44px;align-items:center;justify-content:center;border-radius:8px;background:#111;color:#fff;text-decoration:none;font-weight:700;margin-right:8px">${n}</a>`;
    })
    .join("");
  return htmlPage(
    "Pulse",
    `<p style="color:#8A8F98;font-size:13px;font-weight:700">Visible par vous seul · ${done}/5</p>
     <h1 style="font-size:26px;margin:8px 0 6px">${next.prompt}</h1>
     <p style="color:#9AA3C7;font-size:13px">${next.low} → ${next.high}</p>
     <p style="margin-top:20px">${buttons}</p>
     <p style="margin-top:28px;color:#9AA3C7;font-size:13px">Encore ${missing.length} question${missing.length > 1 ? "s" : ""} pour enregistrer votre semaine. Pas besoin de vous connecter.</p>`,
  );
}
