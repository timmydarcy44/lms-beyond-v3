import type { SupabaseClient } from "@supabase/supabase-js";

export async function fetchProgramPdfBuffer(
  db: SupabaseClient,
  specialization: string,
): Promise<{ buffer: Buffer; filename: string } | null> {
  const program = await db
    .from("byound_school_programs")
    .select("program_pdf_url")
    .eq("specialization", specialization)
    .maybeSingle();
  const storageUrl = String(
    (program.data as { program_pdf_url?: string } | null)?.program_pdf_url ?? "",
  ).trim();
  if (!storageUrl) return null;
  try {
    const pdf = await fetch(storageUrl);
    if (!pdf.ok) return null;
    const buffer = Buffer.from(await pdf.arrayBuffer());
    if (buffer.length < 32) return null;
    const filename = `plaquette-${specialization.replace(/[^a-z0-9-]/gi, "-")}.pdf`;
    return { buffer, filename };
  } catch (error) {
    console.error("[program-pdf]", error);
    return null;
  }
}
