import { NextResponse } from "next/server";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import {
  parseDurationHours,
  parseModuleLevel,
  resolveModulePricing,
} from "@/lib/entreprise/parcours-estimate";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const SELECT =
  "id, title, domain, duration, objectives, cover_url, illustrations, level, intra_price, inter_price, price_on_quote, long_description, is_active, source";

function asObjectives(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item ?? "").trim()).filter(Boolean);
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n|•|;/)
      .map((item) => item.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean);
  }
  return [];
}

export async function GET() {
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if ("superAdminPreview" in access && access.superAdminPreview) {
    return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  }
  if ("configurationRequired" in access && access.configurationRequired) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  let { data, error } = await service
    .from("training_courses")
    .select(SELECT)
    .eq("source", "module")
    .is("organization_id", null)
    .eq("is_active", true)
    .order("domain", { ascending: true })
    .order("title", { ascending: true });

  if (error && /price_on_quote|illustrations|cover_url|level/i.test(error.message)) {
    ({ data, error } = await service
      .from("training_courses")
      .select("id, title, domain, duration, objectives, cover_url, level, intra_price, inter_price, is_active, source")
      .eq("source", "module")
      .is("organization_id", null)
      .eq("is_active", true)
      .order("title", { ascending: true }));
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const modules = (data ?? []).map((row) => {
    const pricing = resolveModulePricing({
      inter_price: typeof row.inter_price === "number" ? row.inter_price : null,
      intra_price: typeof row.intra_price === "number" ? row.intra_price : null,
      price_on_quote: Boolean((row as { price_on_quote?: boolean }).price_on_quote),
    });
    const illustrations = Array.isArray((row as { illustrations?: unknown }).illustrations)
      ? ((row as { illustrations: unknown[] }).illustrations as unknown[])
      : [];
    const illustration = illustrations.map((item) => String(item ?? "").trim()).find((item) => item.startsWith("http"));
    const cover = String(row.cover_url ?? "").trim() || illustration || null;
    const duration = String(row.duration ?? "").trim();
    const longDescription = String((row as { long_description?: string }).long_description ?? "").trim();
    const outcome =
      /à l[’']issue du module, le participant est capable de/i.test(longDescription) ? longDescription : "";
    return {
      id: String(row.id),
      title: String(row.title ?? "Module").trim() || "Module",
      domain: String(row.domain ?? "").trim(),
      duration,
      hours: parseDurationHours(duration),
      level: parseModuleLevel(row.level == null ? null : String(row.level)),
      levelLabel: String(row.level ?? "").trim(),
      objectives: asObjectives(row.objectives),
      coverUrl: cover && cover.startsWith("http") ? cover : null,
      price: pricing.price,
      unit: pricing.unit,
      outcome,
    };
  });

  return NextResponse.json({ modules });
}
