import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import {
  pdcDeleteResponse,
  pdcGetResponse,
  pdcPostResponse,
  pdcPutResponse,
  pdcYearFrom,
} from "@/lib/entreprise/pdc-handlers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function orgIdFrom(id: string) {
  return String(id ?? "").trim();
}

export async function GET(request: Request, context: Ctx) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const orgId = orgIdFrom(id);
  if (!orgId) return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  const year = pdcYearFrom(new URL(request.url).searchParams.get("year"));
  return pdcGetResponse(orgId, year);
}

export async function PUT(request: Request, context: Ctx) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const orgId = orgIdFrom(id);
  if (!orgId) return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  const body = (await request.json().catch(() => ({}))) as { year?: unknown; amount_euros?: unknown };
  return pdcPutResponse(orgId, gate.user.id, body);
}

export async function POST(request: Request, context: Ctx) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const orgId = orgIdFrom(id);
  if (!orgId) return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return pdcPostResponse(orgId, gate.user.id, body);
}

export async function DELETE(request: Request, context: Ctx) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const orgId = orgIdFrom(id);
  if (!orgId) return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  const url = new URL(request.url);
  return pdcDeleteResponse(
    orgId,
    String(url.searchParams.get("id") ?? "").trim(),
    pdcYearFrom(url.searchParams.get("year")),
  );
}
