/** Emails reconnus comme super admins LMS (aligné avec `super-admin.ts`). */
/** Si vous ajoutez un e-mail ici, synchronisez aussi `supabase/migrations/20260503220000_list_organizations_catalogue_rpc.sql` (RPC catalogue galaxies). */

const BUILTIN_SUPER_ADMIN_EMAILS = new Set([
  "timmydarcy44@gmail.com",
  "contentin.cabinet@gmail.com",
  "jerome.picot@byound.fr",
  // Transition rebrand EDGE BS → Byound
  "jerome.picot@edgebs.fr",
]);

function parseSuperAdminEmailsFromEnv(): string[] {
  const raw = process.env.SUPER_ADMIN_EMAILS;
  if (!raw?.trim()) return [];
  return raw
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Ne plus utiliser pour un droit. Source unique : table `super_admins`. */
export function isSuperAdminEmailAllowlisted(_email: string | null | undefined): boolean {
  return false;
}
