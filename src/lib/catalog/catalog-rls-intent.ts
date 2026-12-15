/** Miroir des USING RLS catalogue (session utilisateur, pas service_role). */

const ACTIVE_ACCESS = new Set(["purchased", "manually_granted", "free"]);

export function catalogAccessRowVisibleToSession(row: {
  user_id?: string | null;
  organization_id?: string | null;
  access_status?: string | null;
}, session: { userId: string; orgIds: string[] }): boolean {
  if (row.user_id && row.user_id === session.userId) return true;
  const orgId = row.organization_id;
  return Boolean(orgId && session.orgIds.includes(orgId));
}

export function catalogItemRowVisibleToSession(
  item: { is_active?: boolean | null },
  grants: Array<{
    user_id?: string | null;
    organization_id?: string | null;
    access_status?: string | null;
  }>,
  session: { userId: string | null; orgIds: string[] },
): boolean {
  if (item.is_active) return true;
  if (!session.userId) return false;
  return grants.some(
    (g) =>
      ACTIVE_ACCESS.has(String(g.access_status ?? "")) &&
      catalogAccessRowVisibleToSession(g, { userId: session.userId as string, orgIds: session.orgIds }),
  );
}
