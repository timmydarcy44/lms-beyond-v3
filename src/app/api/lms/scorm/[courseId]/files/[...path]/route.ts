import { NextResponse } from "next/server";
import { authorizeScormCourse, SCORM_BUCKET, scormObjectPath } from "@/lib/lms/scorm-access";
import { scormContentType } from "@/lib/lms/scorm-package";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ courseId: string; path: string[] }> };

export async function GET(_request: Request, context: Ctx) {
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { courseId, path } = await context.params;
  const access = await authorizeScormCourse(service, courseId);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const relative = (path ?? []).join("/");
  const objectPath = scormObjectPath(access.orgId, courseId, relative);
  if (!objectPath) return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
  const downloaded = await service.storage.from(SCORM_BUCKET).download(objectPath);
  if (downloaded.error || !downloaded.data) {
    return NextResponse.json({ error: "Fichier introuvable dans le package." }, { status: 404 });
  }
  const buffer = Buffer.from(await downloaded.data.arrayBuffer());
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": scormContentType(relative),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
