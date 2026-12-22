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
  } | null;
  const material = String(body?.material ?? "").trim().slice(0, 12000);
  if (!material) {
    return NextResponse.json({ error: "Aucun contenu lu pour le moment." }, { status: 400 });
  }

  const courseTitle = String(body?.courseTitle ?? "cette formation").trim().slice(0, 180);
  const messages = asMessages(body);
  const transcript = messages
    .map((turn) => `${turn.role === "user" ? "Apprenant" : "Coach"} : ${turn.content}`)
    .join("\n\n");

  const result = await generateJSON(
    [
      `Formation : ${courseTitle}`,
      "Contenu déjà lu par l'apprenant :",
      material,
      transcript ? `Fil de discussion :\n${transcript}` : "La conversation commence. Saluez brièvement, puis proposez de creuser un point du contenu lu.",
      "Répondez en un seul message de conversation (pas un formulaire). Si l'apprenant pose une question, répondez d'abord. Vous pouvez enchaîner sur une question naturelle, jamais « question 1 / question 2 ».",
    ].join("\n\n"),
    {
      type: "object",
      properties: { reply: { type: "string" }, question: { type: "string" }, feedback: { type: "string" } },
      required: ["reply"],
    },
    "Tu es le coach de révision d'une formation, dans une discussion. Tu vouvoies. Tu ne parles que du contenu fourni. Texte brut, sans markdown. JSON { reply }.",
  );

  const reply = String(result?.reply ?? [result?.feedback, result?.question].filter(Boolean).join("\n\n")).trim();
  if (!reply) {
    return NextResponse.json({ error: "Le coach est indisponible pour le moment." }, { status: 503 });
  }
  return NextResponse.json({ reply, question: reply, feedback: "" });
}
