import type { SupabaseClient } from "@supabase/supabase-js";
import { buildActivityRow } from "@/lib/control/policy";
import { formatPersonName } from "@/lib/control/account-participants-format";

export type AccountContactPatch = {
  userId?: string | null;
  employeeId?: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
};

export async function updateAccountContact(
  service: SupabaseClient,
  params: {
    orgId: string;
    actorUserId: string;
    patch: AccountContactPatch;
  },
) {
  const firstName = formatPersonName(params.patch.firstName) || params.patch.firstName.trim();
  const lastName = formatPersonName(params.patch.lastName) || params.patch.lastName.trim();
  const email = params.patch.email.trim().toLowerCase();
  const phone = params.patch.phone?.trim() || null;
  const jobTitle = params.patch.jobTitle?.trim() || null;
  const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();

  if (!firstName) {
    return { error: "Le prénom est requis.", status: 400 as const };
  }
  if (!email.includes("@") || email.length < 6) {
    return { error: "E-mail invalide.", status: 400 as const };
  }

  let userId = params.patch.userId && !params.patch.userId.startsWith("employee:")
    ? params.patch.userId
    : null;
  let employeeId = params.patch.employeeId || null;

  if (userId) {
    const { data: membership } = await service
      .from("org_memberships")
      .select("user_id")
      .eq("org_id", params.orgId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!membership) {
      return { error: "Cette personne n'est pas membre de ce compte.", status: 404 as const };
    }
  }

  if (!userId && employeeId) {
    const { data: emp } = await service
      .from("employees")
      .select("id, profile_id, email")
      .eq("id", employeeId)
      .eq("company_id", params.orgId)
      .maybeSingle();
    if (!emp) {
      return { error: "Fiche collaborateur introuvable.", status: 404 as const };
    }
    const profileId = String((emp as { profile_id?: string | null }).profile_id ?? "").trim();
    if (profileId) userId = profileId;
  }

  if (!employeeId && userId) {
    const { data: emp } = await service
      .from("employees")
      .select("id")
      .eq("company_id", params.orgId)
      .eq("profile_id", userId)
      .maybeSingle();
    if (emp?.id) employeeId = String(emp.id);
  }

  if (!userId && !employeeId) {
    return { error: "Personne introuvable.", status: 400 as const };
  }

  let previousEmail = "";
  if (userId) {
    const { data: profile } = await service
      .from("profiles")
      .select("email")
      .eq("id", userId)
      .maybeSingle();
    previousEmail = String(profile?.email ?? "").trim().toLowerCase();
  }
  if (!previousEmail && employeeId) {
    const { data: emp } = await service
      .from("employees")
      .select("email")
      .eq("id", employeeId)
      .maybeSingle();
    previousEmail = String(emp?.email ?? "").trim().toLowerCase();
  }

  if (userId) {
    const profilePatch: Record<string, string | null> = {
      first_name: firstName,
      last_name: lastName || null,
      full_name: fullName,
      email,
      phone,
    };
    let updated = await service.from("profiles").update(profilePatch).eq("id", userId);
    if (updated.error && /phone/i.test(updated.error.message)) {
      const { phone: _ignored, ...withoutPhone } = profilePatch;
      updated = await service.from("profiles").update(withoutPhone).eq("id", userId);
    }
    if (updated.error) {
      return { error: updated.error.message, status: 400 as const };
    }

    if (email !== previousEmail) {
      const auth = await service.auth.admin.updateUserById(userId, {
        email,
        email_confirm: true,
      });
      if (auth.error) {
        console.warn("[update-account-contact] auth email", auth.error.message);
      }
    }
  }

  if (employeeId) {
    const employeePatch: Record<string, string | null> = {
      first_name: firstName,
      last_name: lastName || null,
      email,
      phone,
      job_title: jobTitle,
    };
    let empUpdated = await service
      .from("employees")
      .update(employeePatch)
      .eq("id", employeeId)
      .eq("company_id", params.orgId);
    if (empUpdated.error && /phone|job_title/i.test(empUpdated.error.message)) {
      const reduced: Record<string, string | null> = {
        first_name: firstName,
        last_name: lastName || null,
        email,
      };
      empUpdated = await service
        .from("employees")
        .update(reduced)
        .eq("id", employeeId)
        .eq("company_id", params.orgId);
    }
    if (empUpdated.error) {
      return { error: empUpdated.error.message, status: 400 as const };
    }
  }

  const dealPatch: Record<string, string | null> = {
    contact_first_name: firstName,
    contact_last_name: lastName || null,
    email,
    phone,
  };
  if (previousEmail) {
    await service
      .from("crm_pipeline_deals")
      .update(dealPatch)
      .eq("organization_id", params.orgId)
      .ilike("email", previousEmail);
  }

  await service.from("org_activity").insert(
    buildActivityRow({
      orgId: params.orgId,
      actorUserId: params.actorUserId,
      actorType: "byound_on_behalf",
      action: "contact_updated",
      payload: { userId, employeeId, email },
    }),
  );

  return {
    ok: true as const,
    contact: {
      userId,
      employeeId,
      firstName,
      lastName,
      name: fullName,
      email,
      phone,
      jobTitle,
    },
  };
}
