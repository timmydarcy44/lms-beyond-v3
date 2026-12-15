import { NextResponse } from "next/server";
import { sendAgendaEventInvite } from "@/lib/control/agenda/invites";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  if (id.startsWith("ext-")) return NextResponse.json({ error: "Lecture seule" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const result = await sendAgendaEventInvite({
    eventId: id,
    actorId: auth.user.id,
    guestEmail: String(body.email ?? ""),
    guestName: String(body.name ?? ""),
    guestRole: String(body.role ?? ""),
    organizationId: body.organizationId ? String(body.organizationId) : null,
    message: body.message ? String(body.message) : null,
  });
  if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true }, { status: 201 });
}
