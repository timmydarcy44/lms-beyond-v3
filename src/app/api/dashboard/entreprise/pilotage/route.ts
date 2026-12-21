import { readImpersonationContext } from "@/lib/control/session";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import {
  pdcDeleteResponse,
  pdcGetResponse,
  pdcPostResponse,
  pdcPutResponse,
  pdcYearFrom,
} from "@/lib/entreprise/pdc-handlers";

export const dynamic = "force-dynamic";

async function entreprisePdcReadOnly() {
  const impersonation = await readImpersonationContext();
  return Boolean(impersonation && !impersonation.expired && impersonation.mode === "read");
}

export async function GET(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const year = pdcYearFrom(new URL(request.url).searchParams.get("year"));
  return pdcGetResponse(access.organizationId, year, await entreprisePdcReadOnly());
}

export async function PUT(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const body = (await request.json().catch(() => ({}))) as { year?: unknown; amount_euros?: unknown };
  return pdcPutResponse(access.organizationId, access.userId, body, await entreprisePdcReadOnly());
}

export async function POST(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return pdcPostResponse(access.organizationId, access.userId, body, await entreprisePdcReadOnly());
}

export async function DELETE(request: Request) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });
  const url = new URL(request.url);
  return pdcDeleteResponse(
    access.organizationId,
    String(url.searchParams.get("id") ?? "").trim(),
    pdcYearFrom(url.searchParams.get("year")),
    await entreprisePdcReadOnly(),
  );
}
