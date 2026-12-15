import { NextResponse } from "next/server";
import { listAgendaOrgContacts, searchAgendaOrganizations } from "@/lib/control/agenda/contact-search";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const url = new URL(request.url);
  const orgId = url.searchParams.get("orgId")?.trim() ?? "";
  const company = url.searchParams.get("company")?.trim() ?? "";
  if (orgId || company.length >= 2) {
    const items = await listAgendaOrgContacts({ organizationId: orgId || null, organizationName: company });
    return NextResponse.json({ items });
  }
  const q = url.searchParams.get("q") ?? "";
  const items = await searchAgendaOrganizations(q);
  return NextResponse.json({ items });
}
