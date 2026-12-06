"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/** Envoie le JWT en plus des cookies (Safari / course post-login). */
export async function browserAuthHeaders(
  extra: Record<string, string> = {},
): Promise<Record<string, string>> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return extra;
  let session = (await supabase.auth.getSession()).data.session;
  if (!session?.access_token) {
    await new Promise((resolve) => window.setTimeout(resolve, 250));
    session = (await supabase.auth.getSession()).data.session;
  }
  if (!session?.access_token) return extra;
  return { ...extra, Authorization: `Bearer ${session.access_token}` };
}
