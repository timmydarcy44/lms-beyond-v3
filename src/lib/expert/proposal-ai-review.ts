import { generateJSON } from "@/lib/ai/openai-client";
import type { FormationProposal } from "@/lib/expert/formation-proposals";
import { parseProposalProgram } from "@/lib/expert/proposal-program";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type ProposalAiReview = {
  interesting: boolean;
  catalogFit: boolean;
  score: number;
  verdict: string;
  remarks: string[];
  improvements: string[];
};

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function programPlain(program: TrainingProgramSection[]) {
  return program
    .map((section, index) => {
      const chapters = section.chapters
        .map((chapter) => {
          const subs = chapter.subchapters.map((sub) => sub.title).filter(Boolean).join(" ; ");
          return `${chapter.title}${subs ? ` (${subs})` : ""}`;
        })
        .join(" | ");
      return `${index + 1}. ${section.title}${chapters ? ` — ${chapters}` : ""}`;
    })
    .join("\n");
}

export function parseProposalAiReview(value: unknown): ProposalAiReview | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const remarks = Array.isArray(row.remarks) ? row.remarks.map((item) => clip(item, 280)).filter(Boolean).slice(0, 6) : [];
  const improvements = Array.isArray(row.improvements)
    ? row.improvements.map((item) => clip(item, 280)).filter(Boolean).slice(0, 6)
    : [];
  const score = Number(row.score);
  const verdict = clip(row.verdict, 400);
  if (!verdict && !remarks.length) return null;
  return {
    interesting: row.interesting === true,
    catalogFit: row.catalogFit === true,
    score: Number.isFinite(score) ? Math.max(1, Math.min(5, Math.round(score))) : 3,
    verdict,
    remarks,
    improvements,
  };
}

const SCHEMA = {
  type: "object",
  properties: {
    interesting: { type: "boolean" },
    catalogFit: { type: "boolean" },
    score: { type: "number" },
    verdict: { type: "string" },
    remarks: { type: "array", items: { type: "string" } },
    improvements: { type: "array", items: { type: "string" } },
  },
  required: ["interesting", "catalogFit", "score", "verdict", "remarks", "improvements"],
};

export async function generateProposalAiReview(input: {
  title: string;
  tagline?: string | null;
  presentation: string;
  objectives: string;
  prerequisites: string;
  audience: string;
  content: string;
  program: TrainingProgramSection[];
  durationLabel?: string | null;
  formats: string[];
}): Promise<ProposalAiReview | null> {
  const raw = await generateJSON(
    `Formation proposée par un formateur Byound (intra-entreprise, France, Qualiopi).
Titre : ${clip(input.title, 160)}
Accroche : ${clip(input.tagline, 160)}
Durée : ${clip(input.durationLabel, 40) || "—"}
Formats : ${input.formats.join(", ") || "—"}
Présentation :
${clip(input.presentation, 2500)}
Objectifs :
${clip(input.objectives, 1200)}
Prérequis :
${clip(input.prerequisites, 800)}
Public :
${clip(input.audience, 400)}
Contenu :
${clip(input.content, 1200)}
Programme :
${clip(programPlain(input.program), 2500)}

Réponds en JSON. Critères : clarté pédagogique, concrétude (cas, outils, livrable), différenciation vs offres génériques « intro ChatGPT », intérêt commercial Byound, risque de contenu trop vague.
- interesting : utile pour Byound (entreprises)
- catalogFit : assez solide pour le catalogue public entreprises
- score : 1 à 5
- verdict : 2 phrases max, factuel, sans superlatif
- remarks : 2 à 4 constats
- improvements : 2 à 4 pistes concrètes
N’invente aucun chiffre, client, ni tarif.`,
    SCHEMA,
    "Tu aides l’équipe Super Byound à décider. Français, factuel, sans markdown.",
  );
  return parseProposalAiReview(raw);
}

export async function persistProposalAiReview(
  proposalId: string,
  input: Parameters<typeof generateProposalAiReview>[0],
) {
  const review = await generateProposalAiReview(input);
  if (!review) return null;
  const db = getServiceRoleClient();
  if (!db) return review;
  const { error } = await db.from("expert_formation_proposals").update({ ai_review: review }).eq("id", proposalId);
  if (error && !/ai_review|column|schema cache|PGRST/i.test(error.message)) {
    console.error("[proposal-ai-review]", error.message);
  }
  return review;
}

export function mapProposalForAi(row: Record<string, unknown>) {
  return {
    title: String(row.title ?? ""),
    tagline: String(row.tagline ?? "").trim() || null,
    presentation: String(row.presentation ?? ""),
    objectives: String(row.objectives ?? ""),
    prerequisites: String(row.prerequisites ?? ""),
    audience: String(row.audience ?? ""),
    content: String(row.content ?? ""),
    program: parseProposalProgram(row.program_structure),
    durationLabel: String(row.duration_label ?? "").trim(),
    formats: Array.isArray(row.formats) ? row.formats.map((item) => String(item)) : [],
  };
}

export function proposalInputFromRow(
  proposal: Pick<
    FormationProposal,
    "title" | "tagline" | "presentation" | "objectives" | "prerequisites" | "audience" | "content" | "program" | "durationLabel" | "formats"
  >,
) {
  return {
    title: proposal.title,
    tagline: proposal.tagline,
    presentation: proposal.presentation,
    objectives: proposal.objectives,
    prerequisites: proposal.prerequisites,
    audience: proposal.audience,
    content: proposal.content,
    program: proposal.program,
    durationLabel: proposal.durationLabel,
    formats: proposal.formats,
  };
}
