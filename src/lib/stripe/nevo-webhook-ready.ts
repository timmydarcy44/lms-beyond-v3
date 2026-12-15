import type { SupabaseClient } from "@supabase/supabase-js";

export async function nevoWebhookTableReady(db: SupabaseClient): Promise<boolean> {
  const { error } = await db.from("stripe_webhook_events").select("id").limit(1);
  if (!error) return true;
  const msg = error.message ?? "";
  return !/stripe_webhook_events|schema cache|does not exist/i.test(msg);
}
