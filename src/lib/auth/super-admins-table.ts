type SuperAdminLookup = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (col: string, val: string | boolean) => {
        eq: (col: string, val: string | boolean) => {
          maybeSingle: () => Promise<{ data: { user_id?: string } | null }>;
        };
        maybeSingle: () => Promise<{ data: { user_id?: string } | null }>;
      };
    };
  };
};

export async function isListedSuperAdminUser(
  db: SuperAdminLookup | null | undefined,
  userId: string | null | undefined,
): Promise<boolean> {
  if (!db || !userId) return false;
  const { data } = await db
    .from("super_admins")
    .select("user_id")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();
  return Boolean(data?.user_id);
}
