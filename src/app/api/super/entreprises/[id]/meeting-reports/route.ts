import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import {
  listAgendaMeetingReports,
  resolveCompanyMeetingTarget,
} from "@/lib/control/agenda/meeting-report-file";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const { id } = await ctx.params;
  const target = await resolveCompanyMeetingTarget(id);
  if (!target) return NextResponse.json({ reports: [] });
  const reports = await listAgendaMeetingReports(target);
  return NextResponse.json({ reports });
}
