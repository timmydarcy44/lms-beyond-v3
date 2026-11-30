import { looksLikeTestAccount } from "@/lib/control/test-account";
import { sendEmail } from "@/lib/email/resend-client";
import type { SupabaseClient } from "@supabase/supabase-js";

const MANAGER_ROLES = new Set(["entreprise", "admin_hr", "rh", "manager", "admin"]);

export async function notifyFollowManagers(
  db: SupabaseClient,
  input: {
    organizationId: string;
    employeeId: string;
    employeeEmail?: string | null;
    employeeName?: string | null;
    title: string;
    message: string;
    kind: string;
  },
) {
  await db.from("employee_follow_events").insert({
    organization_id: input.organizationId,
    employee_id: input.employeeId,
    kind: input.kind,
    title: input.title,
    description: input.message,
    occurred_at: new Date().toISOString().slice(0, 10),
    author_label: "par le collaborateur",
  });

  const { data: profiles } = await db
    .from("profiles")
    .select("id, email, role, role_type")
    .eq("company_id", input.organizationId);
  const managers = (profiles ?? []).filter((row) => {
    const role = String(row.role ?? "").toLowerCase();
    const roleType = String(row.role_type ?? "").toLowerCase();
    return MANAGER_ROLES.has(role) || MANAGER_ROLES.has(roleType);
  });
  if (managers.length) {
    await db.from("notifications").insert(
      managers.map((row) => ({
        user_id: row.id,
        type: "info",
        title: input.title,
        message: input.message,
        read: false,
      })),
    );
  }

  const employeeIsTest = looksLikeTestAccount({
    email: input.employeeEmail,
    name: input.employeeName,
  });
  if (!employeeIsTest) return;
  for (const manager of managers) {
    const email = String(manager.email ?? "").trim().toLowerCase();
    if (!email || !looksLikeTestAccount({ email })) continue;
    await sendEmail({
      to: email,
      subject: input.title,
      html: `<p>${input.message}</p>`,
      skipBcc: true,
    });
  }
}
