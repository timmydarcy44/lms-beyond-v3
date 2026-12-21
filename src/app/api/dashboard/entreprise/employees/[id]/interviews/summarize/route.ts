import { NextRequest, NextResponse } from "next/server";
import { generateText } from "@/lib/ai/openai-client";
import { isVirtualFollowEmployeeId } from "@/lib/entreprise/follow-demo-store";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = (await request.json().catch(() => null)) as {
    hr_feedback?: string;
    employee_feedback?: string;
    stored_data?: string;
    extra_notes?: string;
    title?: string;
  } | null;
  const hr = String(body?.hr_feedback ?? "").trim();
  const employee = String(body?.employee_feedback ?? "").trim();
  const stored = String(body?.stored_data ?? "").trim();
  const extra = String(body?.extra_notes ?? "").trim();
  if (!hr && !employee && !stored && !extra) {
    return NextResponse.json({ error: "Ajoutez d'abord ce qui a été dit." }, { status: 400 });
  }

  const prompt = `Tu rédiges la synthèse d'un entretien RH déjà tenu. Tutoiement interdit : registre professionnel, vouvoiement si besoin.
N'invente aucun score de test, aucun résultat DISC/IDMC/soft skills, aucune décision qui n'est pas dans les notes.
Si les notes contiennent une grille d'évaluation (critères, notes, cases cochées), tu dois la relire : citer les écarts et les points forts, et en faire le fil des faits et des prochaines étapes. N'invente aucune note absente de la grille.
Titre : ${body?.title || "Entretien"}
Ce que dit la RH :
${hr || "—"}
Ce que dit le collaborateur :
${employee || "—"}
Données / décisions à conserver :
${stored || "—"}
Notes :
${extra || "—"}
Rends 3 courts paragraphes : faits, accords, prochaines étapes.`;

  if (isVirtualFollowEmployeeId(employeeId)) {
    const summary = [hr && `RH : ${hr}`, employee && `Collaborateur : ${employee}`, stored]
      .filter(Boolean)
      .join("\n\n");
    return NextResponse.json({ summary: summary || "Synthèse enregistrée sur cette fiche démo." });
  }

  const text = await generateText(prompt, { maxTokens: 700 });
  if (!text?.trim()) return NextResponse.json({ error: "Synthèse impossible pour le moment." }, { status: 502 });
  return NextResponse.json({ summary: text.trim() });
}
