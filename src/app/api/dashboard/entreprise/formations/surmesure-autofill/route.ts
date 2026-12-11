import { NextRequest, NextResponse } from "next/server";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { generateSurMesureAutofill } from "@/lib/training-courses/surmesure-autofill";
import { loadSurMesureOrgContext } from "@/lib/training-courses/surmesure-org-context";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if ("superAdminPreview" in access && access.superAdminPreview) {
    return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  }
  if ("configurationRequired" in access && access.configurationRequired) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  const body = (await request.json().catch(() => ({}))) as { prompt?: string };
  const prompt = String(body.prompt ?? "").trim();
  if (prompt.length < 8) {
    return NextResponse.json({ error: "Décrivez d’abord le besoin en quelques mots." }, { status: 400 });
  }

  const service = getServiceRoleClient();
  const org = service
    ? await loadSurMesureOrgContext(service, access.organizationId)
    : { name: "Entreprise", siret: null, sector: null, naf: null, city: null };

  const draft = await generateSurMesureAutofill({ prompt, org, includePrices: false });
  if (!draft) {
    return NextResponse.json({ error: "Byound AI n'a pas répondu." }, { status: 503 });
  }

  return NextResponse.json({
    draft: {
      ...draft,
      intra_price: null,
      inter_price: null,
    },
  });
}
