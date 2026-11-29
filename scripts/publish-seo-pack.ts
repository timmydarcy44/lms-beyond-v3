import { createClient } from "@supabase/supabase-js";
import { SEO_PUBLISHED_COPY, liveSeoRow } from "../src/lib/seo/published-copy";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service role manquant.");
  const db = createClient(url, key, { auth: { persistSession: false } });
  const rows = SEO_PUBLISHED_COPY.map((item) => liveSeoRow(item));
  const { error } = await db.from("site_seo_pages").upsert(rows, { onConflict: "path" });
  if (error) throw new Error(error.message);
  console.log(`publié ${rows.length} pages SEO`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
