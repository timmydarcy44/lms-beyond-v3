import { describe, expect, it } from "vitest";
import { BYOUND_SEO_PAGES } from "../catalog";
import { liveSeoRow, SEO_PUBLISHED_COPY } from "../published-copy";
import { seoWordCount } from "../score";

describe("SEO_PUBLISHED_COPY", () => {
  it("couvre toutes les pages du catalogue", () => {
    const paths = new Set(SEO_PUBLISHED_COPY.map((item) => item.path));
    for (const page of BYOUND_SEO_PAGES) {
      expect(paths.has(page.path), page.path).toBe(true);
    }
  });

  it("garde title 50–60 et meta 140–160", () => {
    const fails: string[] = [];
    for (const page of SEO_PUBLISHED_COPY) {
      const t = page.title.length;
      const m = page.meta_description.length;
      if (t < 50 || t > 60) fails.push(`${page.path} title ${t} «${page.title}»`);
      if (m < 140 || m > 160) fails.push(`${page.path} meta ${m}`);
      if (!page.title.toLowerCase().includes(page.focus_keyword.toLowerCase().slice(0, 18))) {
        fails.push(`${page.path} keyword missing in title`);
      }
    }
    expect(fails).toEqual([]);
  });

  it("garde des titles et metas uniques", () => {
    const titles = SEO_PUBLISHED_COPY.map((item) => item.title.toLowerCase());
    const metas = SEO_PUBLISHED_COPY.map((item) => item.meta_description.toLowerCase());
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(metas).size).toBe(metas.length);
  });

  it("prépare un résumé IA, une image OG et au moins deux H2", () => {
    const fails: string[] = [];
    for (const page of SEO_PUBLISHED_COPY) {
      if (seoWordCount(page.ai_summary) < 80) fails.push(`${page.path} summary ${seoWordCount(page.ai_summary)}`);
      if (page.h2.length < 2) fails.push(`${page.path} h2`);
      if (page.faq.length < 2) fails.push(`${page.path} faq`);
      const row = liveSeoRow(page);
      if (!row.og_image_url.startsWith("https://")) fails.push(`${page.path} og`);
    }
    expect(fails).toEqual([]);
  });
});
