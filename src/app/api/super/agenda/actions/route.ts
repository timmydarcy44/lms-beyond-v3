import { NextResponse } from "next/server";
import { upsertAgendaAction } from "@/lib/control/agenda/mutations";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const result = await upsertAgendaAction(body, auth.user.id);
  if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ id: result.id }, { status: result.status });
}
