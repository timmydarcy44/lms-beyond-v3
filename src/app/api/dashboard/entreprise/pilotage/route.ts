import {
  pdcDeleteResponse,
  pdcGetResponse,
  pdcPostResponse,
  pdcPutResponse,
  pdcYearFrom,
  resolveEntreprisePdcAccess,
} from "@/lib/entreprise/pdc-handlers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await resolveEntreprisePdcAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const year = pdcYearFrom(new URL(request.url).searchParams.get("year"));
  return pdcGetResponse(access.orgId, year, access.readOnly);
}

export async function PUT(request: Request) {
  const access = await resolveEntreprisePdcAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const body = (await request.json().catch(() => ({}))) as { year?: unknown; amount_euros?: unknown };
  return pdcPutResponse(access.orgId, access.userId, body, access.readOnly);
}

export async function POST(request: Request) {
  const access = await resolveEntreprisePdcAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return pdcPostResponse(access.orgId, access.userId, body, access.readOnly);
}

export async function DELETE(request: Request) {
  const access = await resolveEntreprisePdcAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const url = new URL(request.url);
  return pdcDeleteResponse(
    access.orgId,
    String(url.searchParams.get("id") ?? "").trim(),
    pdcYearFrom(url.searchParams.get("year")),
    access.readOnly,
  );
}
