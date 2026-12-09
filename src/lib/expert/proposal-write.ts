import {
  clampProposalDayRate,
  clampProposalDays,
  durationLabelFromDays,
  parseProposalProgram,
  priceFromDays,
  programIsFilled,
  programToContent,
} from "@/lib/expert/proposal-program";
import { firstSentence, stripLineList, stripMarkdownCopy } from "@/lib/expert/plain-copy";
import { pedagogyError, parseProposalPedagogy } from "@/lib/expert/proposal-pedagogy";

const FORMATS = ["En entreprise", "Au sein de Byound (Caen)", "E-learning", "Visio"];

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function cleanBlock(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, max) : "";
}

function lines(value: unknown, max: number) {
  return cleanBlock(value, max)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseProposalInput(body: Record<string, unknown> | null) {
  const title = clean(body?.title, 160);
  const presentation = stripMarkdownCopy(cleanBlock(body?.presentation, 4000));
  const tagline = clean(body?.tagline, 160) || firstSentence(presentation, 160);
  const objectives = stripLineList(body?.objectives).map((line) => line.slice(0, 240)).filter(Boolean);
  const prerequisites = stripLineList(body?.prerequisites).map((line) => line.slice(0, 240)).filter(Boolean);
  const audiences = Array.isArray(body?.audiences)
    ? body.audiences.map((item: unknown) => clean(item, 80)).filter(Boolean).slice(0, 12)
    : lines(body?.audience, 2000);
  const program = parseProposalProgram(body?.program);
  const days = clampProposalDays(body?.days);
  const dayRate = clampProposalDayRate(body?.dayRate);
  const priceEur = priceFromDays(days, dayRate);
  const durationLabel = durationLabelFromDays(days);
  const content = programToContent(program).slice(0, 6000);
  const coverUrl = clean(body?.coverUrl, 2000);
  const formats = Array.isArray(body?.formats)
    ? FORMATS.filter((format) => body.formats.map(String).includes(format))
    : [];
  const pedagogy = parseProposalPedagogy(body?.pedagogy ?? body);
  const error =
    title.length < 3
      ? "Indiquez le nom de la formation."
      : presentation.length < 8
        ? "Décrivez la formation."
        : !objectives.length
          ? "Ajoutez au moins un objectif pédagogique."
          : !prerequisites.length
            ? "Ajoutez au moins un prérequis."
            : !audiences.length
              ? "Choisissez au moins un public."
              : !formats.length
                ? "Choisissez au moins un format."
                : !programIsFilled(program) || content.length < 8
                  ? "Ajoutez au moins une section, un chapitre et un sous-chapitre."
                  : !coverUrl
                    ? "Ajoutez une image de couverture."
                    : pedagogyError(pedagogy);
  return {
    error,
    title,
    presentation,
    tagline,
    objectives,
    prerequisites,
    audiences,
    program,
    days,
    dayRate,
    priceEur,
    durationLabel,
    content,
    coverUrl,
    formats,
    pedagogy,
  };
}

export function proposalWritePayload(
  parsed: ReturnType<typeof parseProposalInput>,
  extra: Record<string, unknown> = {},
) {
  return {
    title: parsed.title,
    presentation: parsed.presentation,
    objectives: parsed.objectives.join("\n"),
    prerequisites: parsed.prerequisites.join("\n"),
    audience: parsed.audiences.join("\n"),
    content: parsed.content,
    program_structure: parsed.program,
    price_eur: parsed.priceEur,
    duration_label: parsed.durationLabel,
    duration_days: parsed.days,
    cover_url: parsed.coverUrl,
    tagline: parsed.tagline,
    formats: parsed.formats,
    pedagogy: parsed.pedagogy,
    ...extra,
  };
}

export function missingProposalColumn(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") return true;
  return /column .* does not exist/i.test(error.message ?? "");
}
