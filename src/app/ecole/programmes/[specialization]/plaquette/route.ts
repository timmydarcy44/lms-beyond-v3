import { NextResponse } from "next/server";

import { fetchProgramPdfBuffer } from "@/lib/cfa/fetch-program-pdf";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ specialization: string }> },
) {
  const { specialization } = await context.params;
  const value = decodeURIComponent(specialization || "").trim();
  if (!value) return new NextResponse("Cursus introuvable.", { status: 404 });

  const db = getServiceRoleClient();
  if (!db) return new NextResponse("Service indisponible.", { status: 503 });

  const pdf = await fetchProgramPdfBuffer(db, value);
  if (!pdf) return new NextResponse("Plaquette indisponible.", { status: 404 });

  return new NextResponse(new Uint8Array(pdf.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdf.filename}"`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
