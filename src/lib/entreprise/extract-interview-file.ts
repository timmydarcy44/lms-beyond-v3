import { extractTextWithVision } from "@/lib/ai/openai-client";
import { extractProofPdfText } from "@/lib/skills/extract-proof-pdf";

export const INTERVIEW_FILE_MAX_BYTES = 8_000_000;

const TEXT_EXT = /\.(txt|md|csv)$/i;
const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;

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
    const out = await mammoth.extractRawText({ buffer: input.buffer });
    const text = String(out.value ?? "").trim();
    return text.length >= 20
      ? { text }
      : { text: "", error: "Aucun texte lu dans ce document Word." };
  }

  if (name.endsWith(".pdf") || mime === "application/pdf") {
    const pdf = await extractProofPdfText(input.buffer);
    if (pdf.text.trim().length >= 30) return { text: pdf.text };
    const vision = await extractTextWithVision(input.buffer, "application/pdf");
    if (vision && vision.trim().length >= 20) return { text: vision };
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
    );
    if (vision && vision.trim().length >= 20) return { text: vision };
    return { text: "", error: "Aucun texte lu sur l'image." };
  }

  return { text: "", error: "Formats acceptés : PDF, Word (.docx), image ou texte." };
}
