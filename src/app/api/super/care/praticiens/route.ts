import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { bindPraticienProfile, grantCarePraticienAccess, PRATICIEN_DASHBOARD_PATH } from "@/lib/care/grant-praticien-access";
import { sendCrmUserPasswordInvite } from "@/lib/crm/send-crm-user-password-invite";
import { provisionExpertAuthUser } from "@/lib/expert/provision-expert-auth";
import { publicAppUrl } from "@/lib/env";
import { getServiceRoleClient } from "@/lib/supabase/server";

function clean(value: unknown) {
  return String(value ?? "").trim();
}

export async function POST(request: NextRequest) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  const firstName = clean(body.firstName);
  const lastName = clean(body.lastName);
  const email = clean(body.email).toLowerCase();
  const phone = clean(body.phone) || null;
  if (!firstName || !lastName || !email.includes("@")) {
    return NextResponse.json({ error: "Prénom, nom et email sont requis." }, { status: 400 });
  }

  const origin = publicAppUrl() || new URL("/", request.url).origin;
  const auth = await provisionExpertAuthUser(db, {
    email,
    firstName,
    lastName,
    redirectTo: `${origin}${PRATICIEN_DASHBOARD_PATH}`,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 400 });
  }

  const password = clean(body.password);
  await db.auth.admin.updateUserById(auth.userId, {
    email_confirm: true,
    ...(password.length >= 8 ? { password } : {}),
    user_metadata: {
      first_name: firstName,
      last_name: lastName,
      full_name: `${firstName} ${lastName}`.trim(),
      role: "praticien",
      role_type: "praticien",
      account_type: "praticien",
      signup_source: "super_care_praticien",
      needs_password_setup: password.length >= 8 ? false : true,
    },
  });

  const existing = await db.from("experts").select("id").ilike("email", email).maybeSingle();
  const expertId = String(existing.data?.id ?? auth.userId);

  const row = {
    id: expertId,
    email,
    first_name: firstName,
    last_name: lastName,
    headline: "Praticien Byound Care",
    review_status: "approved",
    is_active: true,
    is_care_expert: true,
    wants_certification: false,
  };
  let { error } = await db.from("experts").upsert(row, { onConflict: "id" });
  if (error && /is_care_expert/i.test(error.message)) {
    const without = { ...row } as Record<string, unknown>;
    delete without.is_care_expert;
    ({ error } = await db.from("experts").upsert(without, { onConflict: "id" }));
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  try {
    await grantCarePraticienAccess(db, expertId);
  } catch (grantError) {
    return NextResponse.json(
      { error: grantError instanceof Error ? grantError.message : "Impossible d’ouvrir l’espace praticien." },
      { status: 500 },
    );
  }

  await bindPraticienProfile(db, {
    userId: auth.userId,
    email,
    firstName,
    lastName,
    phone,
  });
  if (expertId !== auth.userId) {
    await bindPraticienProfile(db, { userId: expertId, email, firstName, lastName, phone });
  }

  let inviteSent = false;
  let warning: string | undefined;
  if (password.length >= 8) {
    inviteSent = false;
  } else if (auth.isNewAuthUser && !auth.inviteSent) {
    const invite = await sendCrmUserPasswordInvite(db, {
      email,
      firstName,
      role: "praticien",
      nextPath: PRATICIEN_DASHBOARD_PATH,
      flow: "expert",
    });
    if (invite.ok) inviteSent = true;
    else warning = "Praticien créé, mais l’email de mot de passe n’a pas pu être envoyé.";
  } else if (!auth.isNewAuthUser) {
    warning = "Compte existant : l’accès /dashboard/praticien est ouvert.";
  } else {
    inviteSent = true;
  }

  revalidatePath("/super/care/praticiens");
  revalidatePath("/super/care/coach");
  revalidatePath("/super/experts");
  revalidatePath("/care/praticiens");

  return NextResponse.json({ id: expertId, inviteSent, warning });
}
