import { NextRequest, NextResponse } from "next/server";

import { generateJSON } from "@/lib/ai/openai-client";
import { stripLineList } from "@/lib/expert/plain-copy";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    kind?: string;
    title?: string;
    prompt?: string;
    context?: string;
  } | null;
  const kind = body?.kind === "prerequis" ? "prérequis" : "objectifs pédagogiques";
  const title = String(body?.title ?? "").trim();
  const prompt = String(body?.prompt ?? "").trim();
  const context = String(body?.context ?? "").trim().slice(0, 4000);
  if (prompt.length < 8 && title.length < 3 && context.length < 40) {
    return NextResponse.json({ error: "Décrivez le sujet, ou donnez d'abord un titre à la formation." }, { status: 400 });
  }
  const result = await generateJSON(
    `Formation : ${title || "sans titre"}. Présentation déjà rédigée : ${context || "non précisée"}. Consigne : ${prompt || "Appuie-toi sur la présentation."}. Propose 5 ${kind}, une idée par ligne, concrets, en français. Texte brut, aucun markdown ni **. Pas de superlatif. N'invente aucun chiffre.`,
    { type: "object", properties: { lines: { type: "array", items: { type: "string" } } }, required: ["lines"] },
    "Tu réponds uniquement avec un JSON {\"lines\": string[]}.",
  );
  const lines = stripLineList(Array.isArray(result?.lines) ? result.lines.join("\n") : "").slice(0, 8);
  if (!lines.length) return NextResponse.json({ error: "L'IA n'a pas pu générer de lignes." }, { status: 502 });
  return NextResponse.json({ lines });
}
