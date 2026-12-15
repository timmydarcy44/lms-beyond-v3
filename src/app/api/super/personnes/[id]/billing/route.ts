import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { listPersonBilling, type PersonBillingParty } from "@/lib/billing/person-billing";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: personId } = await context.params;
  const supabase = await getServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const partyRaw = request.nextUrl.searchParams.get("party");
  const party: PersonBillingParty = partyRaw === "expert" ? "expert" : "btoc";
  const emailParam = request.nextUrl.searchParams.get("email");

  let email = emailParam ? String(emailParam) : null;
  if (!email) {
    if (party === "expert") {
      const { data: expert } = await service.from("experts").select("email").eq("id", personId).maybeSingle();
      email = expert?.email ? String(expert.email) : null;
    } else {
      const { data: profile } = await service.from("profiles").select("email").eq("id", personId).maybeSingle();
      email = profile?.email ? String(profile.email) : null;
    }
  }

  const billing = await listPersonBilling(service, { personId, email, party });
  return NextResponse.json(billing);
}
