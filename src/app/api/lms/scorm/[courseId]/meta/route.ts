import { NextResponse } from "next/server";
import { authorizeScormCourse, SCORM_BUCKET } from "@/lib/lms/scorm-access";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ courseId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { courseId } = await context.params;
  const access = await authorizeScormCourse(service, courseId);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const downloaded = await service.storage.from(SCORM_BUCKET).download(`${access.orgId}/${courseId}/meta.json`);
  if (downloaded.error || !downloaded.data) {
    return NextResponse.json({ error: "Métadonnées SCORM introuvables." }, { status: 404 });
  }
  const meta = JSON.parse(await downloaded.data.text()) as { launchPath?: string; format?: string };
  return NextResponse.json({
    launchPath: meta.launchPath,
    format: meta.format,
    src: `/api/lms/scorm/${courseId}/files/${meta.launchPath ?? ""}`,
  });
}
