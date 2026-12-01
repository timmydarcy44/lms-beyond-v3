import { NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const query = String(body.q ?? body.query ?? "").trim().slice(0, 200);
  const format = String(body.format ?? "").trim().slice(0, 40) || null;
  const theme = String(body.theme ?? "").trim().slice(0, 80) || null;
  const financement = String(body.financement ?? "").trim().slice(0, 40) || null;
  if (!query && !format && !theme && !financement) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const service = getServiceRoleClient();
  if (service) {
    const { error } = await service.from("catalog_search_queries").insert({
      query: query || "(filtre)",
      format,
      theme,
      financement,
    });
    if (error && error.code !== "42P01") {
      console.warn("[catalog-search]", error.message);
    }
  }

  return NextResponse.json({ ok: true });
}
