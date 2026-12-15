import type { SupabaseClient } from "@supabase/supabase-js";

export async function userMayAccessTest(
  db: SupabaseClient,
  userId: string,
  test: Record<string, unknown>,
): Promise<boolean> {
  const author = String(test.created_by ?? test.user_id ?? test.author_id ?? "").trim();
  if (author && author === userId) return true;

  const assigned = test.assigned_user_ids;
  if (Array.isArray(assigned) && assigned.map(String).includes(userId)) return true;
  if (String(test.assigned_user_id ?? "").trim() === userId) return true;

  const orgId = String(test.org_id ?? "").trim();
  if (orgId) {
    const { data: membership } = await db
      .from("org_memberships")
      .select("org_id")
      .eq("org_id", orgId)
      .eq("user_id", userId)
      .maybeSingle();
    if (membership) return true;
  }

  const itemId = String(test.catalog_item_id ?? test.id ?? "").trim();
  if (itemId) {
    const { data: access } = await db
      .from("catalog_access")
      .select("id")
      .eq("user_id", userId)
      .eq("catalog_item_id", itemId)
      .maybeSingle();
    if (access) return true;

    const { data: memberships } = await db
      .from("org_memberships")
      .select("org_id")
      .eq("user_id", userId)
      .limit(50);
    const orgIds = (memberships ?? [])
      .map((row) => String((row as { org_id?: string }).org_id ?? "").trim())
      .filter(Boolean);
    if (orgIds.length) {
      const { data: orgAccess } = await db
        .from("catalog_access")
        .select("id")
        .eq("catalog_item_id", itemId)
        .in("organization_id", orgIds)
        .limit(1);
      if (orgAccess && orgAccess.length > 0) return true;
    }
  }

  const { data: sa } = await db
    .from("super_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return Boolean(sa?.user_id);
}
