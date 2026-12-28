import { isByoundCarePraticienEmail } from "@/lib/care/praticien-emails";
import { ensureCareProfile, ensureDefaultCareService } from "@/lib/care/ensure-profile";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import type { getServiceRoleClient } from "@/lib/supabase/server";

type Db = NonNullable<ReturnType<typeof getServiceRoleClient>>;

export const PRATICIEN_DASHBOARD_PATH = "/dashboard/praticien";

export function canOpenPraticienDashboard(input: {
  email?: string | null;
  isCareExpert?: boolean | null;
}) {
  if (isJadeDemoEmail(input.email)) return true;
  if (isByoundCarePraticienEmail(input.email)) return true;
  return Boolean(input.isCareExpert);
}

function ignoredSchema(message?: string) {
  return Boolean(message && /does not exist|schema cache|42P01|PGRST205|PGRST204/i.test(message));
}

export async function grantCarePraticienAccess(db: Db, expertId: string) {
  const now = new Date().toISOString();
  const expert = await db
    .from("experts")
    .update({
      is_care_expert: true,
      is_active: true,
      review_status: "approved",
    })
    .eq("id", expertId);
  if (expert.error && !ignoredSchema(expert.error.message)) {
    throw new Error(expert.error.message);
  }

  const membership = await db.from("expert_memberships").upsert(
    {
      expert_id: expertId,
      pole: "care",
      status: "active",
      joined_at: now,
      updated_at: now,
    },
    { onConflict: "expert_id,pole" },
  );
  if (membership.error && !ignoredSchema(membership.error.message)) {
    console.error("[grantCarePraticienAccess] memberships", membership.error.message);
  }

  await ensureCareProfile(db, expertId);
  try {
    await ensureDefaultCareService(db, expertId);
  } catch (error) {
    console.error("[grantCarePraticienAccess] service", error instanceof Error ? error.message : error);
  }
  await db
    .from("care_profiles")
    .update({ is_care: true, published: true, updated_at: now })
    .eq("expert_id", expertId);
}

export async function bindPraticienProfile(
  db: Db,
  input: {
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
  },
) {
  const fullName = [input.firstName, input.lastName].filter(Boolean).join(" ").trim();
  const payload = {
    id: input.userId,
    email: input.email,
    first_name: input.firstName,
    last_name: input.lastName,
    full_name: fullName,
    phone: input.phone ?? null,
    role: "praticien",
  };
  let { error } = await db.from("profiles").upsert(payload, { onConflict: "id" });
  if (error && /role|check/i.test(error.message)) {
    ({ error } = await db.from("profiles").upsert({ ...payload, role: "expert" }, { onConflict: "id" }));
  }
  if (error && !ignoredSchema(error.message)) {
    console.error("[bindPraticienProfile] profiles", error.message);
  }
  const roles = await db.from("user_roles").upsert(
    { user_id: input.userId, role: "praticien" },
    { onConflict: "user_id,role" },
  );
  if (roles.error && !ignoredSchema(roles.error.message)) {
    await db.from("user_roles").insert({ user_id: input.userId, role: "praticien" });
  }
}
