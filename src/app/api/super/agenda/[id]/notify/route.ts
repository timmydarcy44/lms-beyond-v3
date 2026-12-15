import { NextResponse } from "next/server";
import { notifyAgendaEventScheduled } from "@/lib/control/agenda/notify-scheduled";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  if (id.startsWith("ext-")) return NextResponse.json({ error: "Lecture seule" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const result = await notifyAgendaEventScheduled({
      eventId: id,
      extraContactEmail: String(body.contactEmail ?? body.contact_email ?? ""),
      skipEmails: Array.isArray(body.skipEmails) ? body.skipEmails.map(String) : [],
    });
    return NextResponse.json({ ok: true, sent: result.sent });
  } catch (error) {
    console.error("[agenda] notify", error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
