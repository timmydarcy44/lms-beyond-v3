import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Consentement de l’alternant pour que le tuteur puisse parler de la RQTH. */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { granted?: boolean };
  const granted = body.granted !== false;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const cases = await db.from("disability_cases").select("id").eq("person_profile_id", session.id);
  const ids = (cases.data ?? []).map((row) => String(row.id));
  if (!ids.length) return NextResponse.json({ error: "Aucun dossier handicap." }, { status: 404 });
  const { error } = await db
    .from("disability_cases")
    .update({
      rqth_share_consent_at: granted ? new Date().toISOString() : null,
      rqth_share_consent_by: granted ? session.id : null,
      updated_at: new Date().toISOString(),
    })
    .in("id", ids);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, granted });
}
