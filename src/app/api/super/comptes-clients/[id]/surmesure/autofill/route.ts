import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { generateSurMesureAutofill } from "@/lib/training-courses/surmesure-autofill";
import { loadSurMesureOrgContext } from "@/lib/training-courses/surmesure-org-context";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId } = await context.params;
  const supabase = await getServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    prompt?: string;
    company?: { name?: string; siret?: string; sector?: string; naf?: string; city?: string };
  };
  const prompt = String(body.prompt ?? "").trim();
  if (prompt.length < 8) {
    return NextResponse.json(
      { error: "Décrivez le besoin client en quelques mots au minimum." },
      { status: 400 },
    );
  }

  const service = getServiceRoleClient();
  const loaded = service ? await loadSurMesureOrgContext(service, orgId) : null;
  const orgCtx = {
    name: String(body.company?.name ?? loaded?.name ?? "Entreprise").trim() || "Entreprise",
    siret: String(body.company?.siret ?? loaded?.siret ?? "").replace(/\D/g, "") || null,
    sector: String(body.company?.sector ?? loaded?.sector ?? "").trim() || null,
    naf: String(body.company?.naf ?? loaded?.naf ?? "").trim() || null,
    city: String(body.company?.city ?? loaded?.city ?? "").trim() || null,
  };

  const draft = await generateSurMesureAutofill({ prompt, org: orgCtx, includePrices: true });
  if (!draft) {
    return NextResponse.json({ error: "IA indisponible — vérifiez OPENAI_API_KEY" }, { status: 503 });
  }

  return NextResponse.json({ draft, company: orgCtx });
}
