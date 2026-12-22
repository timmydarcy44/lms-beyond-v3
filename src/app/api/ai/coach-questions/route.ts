import { NextResponse } from "next/server";
import { generateJSON } from "@/lib/ai/openai-client";
import { getServerClient } from "@/lib/supabase/server";

type Turn = { question?: string; answer?: string; role?: string; content?: string };

function asMessages(body: { history?: Turn[]; messages?: Turn[] } | null) {
  if (Array.isArray(body?.messages) && body.messages.length) {
    return body.messages
      .map((turn) => ({
        role: turn.role === "user" ? "user" : "assistant",
        content: String(turn.content ?? "").trim().slice(0, 1200),
      }))
      .filter((turn) => turn.content)
      .slice(-16);
  }
  const history = Array.isArray(body?.history) ? body.history : [];
  const out: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const turn of history.slice(-8)) {
    const question = String(turn.question ?? "").trim();
    const answer = String(turn.answer ?? "").trim();
    if (question) out.push({ role: "assistant", content: question.slice(0, 1200) });
    if (answer) out.push({ role: "user", content: answer.slice(0, 1200) });
  }
  return out;
}

export async function POST(request: Request) {
  const supabase = await getServerClient();
  if (!supabase) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    courseTitle?: string;
    material?: string;
    history?: Turn[];
    messages?: Turn[];
    intent?: string;
  } | null;
  const material = String(body?.material ?? "").trim().slice(0, 14000);
  if (!material) {
    return NextResponse.json({ error: "Aucun contenu de formation pour le moment." }, { status: 400 });
  }

  const courseTitle = String(body?.courseTitle ?? "cette formation").trim().slice(0, 180);
  const intent = String(body?.intent ?? "discuss");
  const messages = asMessages(body);
  const transcript = messages
    .map((turn) => `${turn.role === "user" ? "Apprenant" : "Coach"} : ${turn.content}`)
    .join("\n\n");
  const intentLine =
    intent === "summarize"
      ? "Fais un résumé clair et court du contenu fourni, sans dire qu'une section est terminée."
      : intent === "explain"
        ? "Explique simplement le contenu, comme à quelqu'un qui découvre, sans jargon."
        : "Réponds en un seul message de conversation. Si l'apprenant pose une question, réponds d'abord. Tu peux enchaîner une question naturelle, jamais un formulaire.";

  const result = await generateJSON(
    [
      `Formation : ${courseTitle}`,
      "Contenu de la formation (l'apprenant peut être en cours de lecture) :",
      material,
      transcript ? `Fil de discussion :\n${transcript}` : "La conversation est déjà ouverte par un salut. Continue naturellement.",
      intentLine,
      "Ne dis jamais qu'une section est terminée. N'invente rien hors contenu. Texte brut, sans markdown.",
    ].join("\n\n"),
    {
      type: "object",
      properties: { reply: { type: "string" }, sourceRef: { type: "string" } },
      required: ["reply"],
    },
    "Tu es Coach Byound. Tutoiement. JSON { reply, sourceRef? }.",
  );

  const reply = String(result?.reply ?? [result?.feedback, result?.question].filter(Boolean).join("\n\n")).trim();
  if (!reply) {
    return NextResponse.json({ error: "Le coach est indisponible pour le moment." }, { status: 503 });
  }
  return NextResponse.json({
    reply,
    question: reply,
    feedback: "",
    sourceRef: String(result?.sourceRef ?? "").trim() || null,
  });
}
