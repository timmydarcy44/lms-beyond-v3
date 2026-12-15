import { NextResponse } from "next/server";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const session = await getServerClient();
  if (!session) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }
  const {
    data: { user },
  } = await session.auth.getUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (text(body.company_id)) {
    return NextResponse.json({ error: "company_id interdit" }, { status: 403 });
  }

  const db = getServiceRoleClient();
  if (!db) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  const profile = await db
    .from("profiles")
    .select("company_id, entreprise_id")
    .eq("id", user.id)
    .maybeSingle();
  const row = profile.data as { company_id?: string | null; entreprise_id?: string | null } | null;
  if (text(row?.company_id) || text(row?.entreprise_id)) {
    return NextResponse.json({ error: "Déjà rattaché à une entreprise" }, { status: 403 });
  }

  const memberships = await db.from("org_memberships").select("org_id").eq("user_id", user.id).limit(1);
  if ((memberships.data ?? []).length > 0) {
    return NextResponse.json({ error: "Déjà rattaché à une entreprise" }, { status: 403 });
  }

  let companyId: string | null = null;
  const inviteToken = text(body.invite_token);

  if (inviteToken) {
    const invite = await db
      .from("pending_invitations")
      .select("id, email, status, company_id")
      .eq("id", inviteToken)
      .maybeSingle();
    const inv = invite.data as
      | { email?: string | null; status?: string | null; company_id?: string | null }
      | null;
    const inviteEmail = text(inv?.email).toLowerCase();
    const userEmail = text(user.email).toLowerCase();
    if (
      !inv ||
      inviteEmail !== userEmail ||
      text(inv.status) !== "sent" ||
      !text(inv.company_id)
    ) {
      return NextResponse.json({ error: "Invitation invalide" }, { status: 403 });
    }
    const company = await db.from("companies").select("id").eq("id", inv.company_id).maybeSingle();
    companyId = text((company.data as { id?: string } | null)?.id) || null;
    if (!companyId) {
      return NextResponse.json({ error: "Invitation invalide" }, { status: 403 });
    }
  } else {
    const companyName = text(body.company_name);
    if (!companyName) {
      return NextResponse.json({ error: "company_name requis" }, { status: 400 });
    }
    const created = await db
      .from("companies")
      .insert({
        name: companyName,
        owner_email: user.email ?? null,
      })
      .select("id")
      .maybeSingle();
    companyId = text((created.data as { id?: string } | null)?.id) || null;
    if (!companyId) {
      return NextResponse.json(
        { error: created.error?.message ?? "Impossible de créer l'entreprise" },
        { status: 500 },
      );
    }
  }

  const { error } = await db.from("profiles").upsert(
    {
      id: user.id,
      email: user.email ?? null,
      first_name: text(body.first_name) || null,
      last_name: text(body.last_name) || null,
      phone: text(body.phone) || null,
      role: "admin_hr",
      company_id: companyId,
    },
    { onConflict: "id" },
  );
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, company_id: companyId });
}
