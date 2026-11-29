import { createClient } from "@supabase/supabase-js";
import { SEO_PUBLISHED_COPY, liveSeoRow } from "../src/lib/seo/published-copy";
import { scoreSeoPage, type SeoPageForScore, type SeoScorePeer } from "../src/lib/seo/score";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service role manquant.");
  const db = createClient(url, key, { auth: { persistSession: false } });
  const rows = SEO_PUBLISHED_COPY.map((item) => liveSeoRow(item));
  const peers: SeoScorePeer[] = rows.map((row) => ({
    path: row.path,
    title: row.title,
    meta_description: row.meta_description,
  }));

  const scoredRows = rows.map((row) => {
    const page: SeoPageForScore = {
      path: row.path,
      title: row.title,
      meta_description: row.meta_description,
      focus_keyword: row.focus_keyword,
      canonical_url: row.canonical_url,
      og_image_url: row.og_image_url,
      jsonld_types: row.jsonld_types,
      h1: row.h1,
      h2: row.h2,
      headings: null,
      faq: row.faq,
      ai_summary: row.ai_summary,
      noindex: false,
    };
    return { ...row, score: scoreSeoPage(page, peers).score };
  });

  const { error } = await db.from("site_seo_pages").upsert(scoredRows, { onConflict: "path" });
  if (error) throw new Error(error.message);

  const now = new Date().toISOString();
  for (const row of scoredRows) {
    const page: SeoPageForScore = {
      path: row.path,
      title: row.title,
      meta_description: row.meta_description,
      focus_keyword: row.focus_keyword,
      canonical_url: row.canonical_url,
      og_image_url: row.og_image_url,
      jsonld_types: row.jsonld_types,
      h1: row.h1,
      h2: row.h2,
      headings: null,
      faq: row.faq,
      ai_summary: row.ai_summary,
      noindex: false,
    };
    const checks = scoreSeoPage(page, peers).checks;
    await db.from("seo_page_checks").delete().eq("path", row.path);
    await db.from("seo_page_checks").insert(
      checks.map((check) => ({
        path: row.path,
        check_id: check.id,
        passed: check.passed,
        message: check.message,
        category: check.category,
        weight: check.weight,
        computed_at: now,
      })),
    );
  }

  const avg = Math.round(scoredRows.reduce((sum, row) => sum + row.score, 0) / scoredRows.length);
  const orange = scoredRows.filter((row) => row.score < 80);
  console.log(`publié ${scoredRows.length} pages, score moyen ${avg}`);
  if (orange.length) {
    console.log(`sous 80 : ${orange.map((row) => `${row.path}:${row.score}`).join(", ")}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
