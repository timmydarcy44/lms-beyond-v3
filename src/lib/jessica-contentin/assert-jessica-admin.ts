import type { User } from "@supabase/supabase-js";
import { requireJessicaStudio } from "@/lib/auth/require-jessica-studio";

/** @deprecated Préférer requireJessicaStudio() (401 vs 403). Conservé pour les call sites existants. */
export async function assertJessicaAdmin(): Promise<User | null> {
  const gate = await requireJessicaStudio();
  return gate.ok ? gate.user : null;
}
