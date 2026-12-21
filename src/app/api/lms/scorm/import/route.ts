import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { importScormCourse } from "@/lib/lms/import-scorm-course";
import { SCORM_ZIP_MAX_BYTES } from "@/lib/lms/scorm-package";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Déposez un fichier ZIP SCORM." }, { status: 400 });
  }
  if (file.size > SCORM_ZIP_MAX_BYTES) {
    return NextResponse.json({ error: "Fichier trop lourd (40 Mo max)." }, { status: 400 });
  }

  const asByound = String(form?.get("publisher") ?? "") === "byound";
  let orgId = "";
  let userId = "";
  if (asByound) {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;
    userId = gate.user.id;
    orgId = String(form?.get("org_id") ?? "").trim();
    if (!orgId) {
      const { data } = await service.from("organizations").select("id").eq("slug", "byound-5gfu").maybeSingle();
      orgId = String(data?.id ?? "");
    }
    if (!orgId) return NextResponse.json({ error: "Organisation Byound introuvable." }, { status: 400 });
  } else {
    const access = await resolveEntrepriseOverviewAccess();
    if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
    if (!("organizationId" in access) || !access.organizationId) {
      return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
    }
    orgId = access.organizationId;
    userId = access.userId;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    const imported = await importScormCourse({
      service,
      orgId,
      userId,
      fileName: file.name,
      bytes,
      publisher: asByound ? "byound" : undefined,
    });
    return NextResponse.json(imported);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Import SCORM impossible." },
      { status: 400 },
    );
  }
}
