import { extractTextWithVision } from "@/lib/ai/openai-client";
import {
  htmlTablesToMarkdown,
  INTERVIEW_VISION_PROMPT,
  interviewTextLacksGridScores,
} from "@/lib/entreprise/interview-cr-extract";
import { extractProofPdfText } from "@/lib/skills/extract-proof-pdf";

export const INTERVIEW_FILE_MAX_BYTES = 8_000_000;
const INTERVIEW_PDF_MAX_CHARS = 40_000;

const TEXT_EXT = /\.(txt|md|csv)$/i;
const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;

export type PdfTextItem = { str: string; x: number; y: number };

/** Reconstruit les lignes et colonnes d'une page PDF (grilles) à partir des positions. */
export function layoutPdfItemsToText(items: PdfTextItem[]): string {
  const rows = items
    .map((item) => ({
      str: String(item.str ?? "").trim(),
      x: Number(item.x) || 0,
      y: Math.round(Number(item.y) || 0),
    }))
    .filter((item) => item.str);
  rows.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: PdfTextItem[][] = [];
  for (const item of rows) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last[0].y - item.y) <= 4) last.push(item);
    else lines.push([item]);
  }
  return lines
    .map((line) => {
      const ordered = [...line].sort((a, b) => a.x - b.x);
      const cells: string[] = [];
      let prevRight = -999;
      for (const cell of ordered) {
        if (cells.length && cell.x - prevRight > 16) cells.push(" | ");
        else if (cells.length) cells.push(" ");
        cells.push(cell.str);
        prevRight = cell.x + Math.min(80, cell.str.length * 4.2);
      }
      return cells.join("").replace(/[ \t]+\|[ \t]+/g, " | ");
    })
    .join("\n");
}

async function extractInterviewPdfLayout(buffer: Buffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  try {
    pdfjs.GlobalWorkerOptions.workerSrc = "";
  } catch {
    /* ignore */
  }
  const loadingTask = pdfjs.getDocument({
    data: Uint8Array.from(buffer),
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
  });
  const doc = await loadingTask.promise;
  const parts: string[] = [];
  const pages = Math.min(doc.numPages, 20);
  for (let i = 1; i <= pages; i += 1) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const items: PdfTextItem[] = [];
    for (const raw of content.items as Array<{ str?: string; transform?: number[] }>) {
      const str = String(raw.str ?? "").trim();
      if (!str) continue;
      items.push({
        str,
        x: Number(raw.transform?.[4] ?? 0),
        y: Number(raw.transform?.[5] ?? 0),
      });
    }
    const pageText = layoutPdfItemsToText(items);
    if (pageText.trim()) parts.push(pageText.trim());
  }
  try {
    await doc.destroy();
  } catch {
    /* ignore */
  }
  return parts.join("\n\n").trim().slice(0, INTERVIEW_PDF_MAX_CHARS);
}

export async function extractInterviewFileText(input: {
  name: string;
  type: string;
  buffer: Buffer;
}): Promise<{ text: string; error?: string }> {
  const name = input.name.toLowerCase();
  const mime = (input.type || "").toLowerCase();

  if (mime.startsWith("text/") || TEXT_EXT.test(name)) {
    const text = input.buffer.toString("utf8").trim();
    return text.length >= 20 ? { text } : { text: "", error: "Fichier texte trop court." };
  }

  if (name.endsWith(".docx") || mime.includes("wordprocessingml")) {
    const mammoth = await import("mammoth");
    const html = await mammoth.convertToHtml({ buffer: input.buffer });
    const raw = await mammoth.extractRawText({ buffer: input.buffer });
    const tables = htmlTablesToMarkdown(String(html.value ?? ""));
    const body = String(raw.value ?? "").trim();
    const text = `${tables}\n\n${body}`.trim();
    return text.length >= 20
      ? { text }
      : { text: "", error: "Aucun texte lu dans ce document Word." };
  }

  if (name.endsWith(".pdf") || mime === "application/pdf") {
    let layout = "";
    try {
      layout = await extractInterviewPdfLayout(input.buffer);
    } catch {
      layout = "";
    }
    const pdf = layout.trim().length >= 30 ? { text: layout, error: null } : await extractProofPdfText(input.buffer);
    if (pdf.text.trim().length >= 30) {
      const looksScannedGrid =
        pdf.text.length < 80 ||
        (/grille|évaluation|evaluation|critère|critere|compétence/i.test(pdf.text) &&
          !/\|/.test(pdf.text) &&
          pdf.text.length < 400);
      if (!looksScannedGrid && !interviewTextLacksGridScores(pdf.text)) return { text: pdf.text };
    }
    const vision = await extractTextWithVision(input.buffer, "application/pdf", {
      prompt: INTERVIEW_VISION_PROMPT,
      maxTokens: 6000,
    });
    if (vision && vision.trim().length >= 20) {
      const merged = [pdf.text.trim(), vision.trim()].filter(Boolean).join("\n\n");
      return { text: merged.slice(0, INTERVIEW_PDF_MAX_CHARS) };
    }
    if (pdf.text.trim().length >= 30) return { text: pdf.text };
    return {
      text: "",
      error: pdf.error
        ? "Extraction du PDF impossible."
        : "PDF illisible (scan). Essayez une photo plus nette ou collez le texte.",
    };
  }

  if (mime.startsWith("image/") || IMAGE_EXT.test(name)) {
    const vision = await extractTextWithVision(
      input.buffer,
      mime.startsWith("image/") ? mime : "image/jpeg",
      { prompt: INTERVIEW_VISION_PROMPT, maxTokens: 6000 },
    );
    if (vision && vision.trim().length >= 20) return { text: vision };
    return { text: "", error: "Aucun texte lu sur l'image." };
  }

  return { text: "", error: "Formats acceptés : PDF, Word (.docx), image ou texte." };
}
