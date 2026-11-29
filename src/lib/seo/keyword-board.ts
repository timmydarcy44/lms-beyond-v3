import type { SiteQueryRank } from "@/lib/seo/gsc";
import {
  listSeoKeywordTargets,
  resolveSeoKeywordStrategy,
  seoClusterLabel,
  type SeoCluster,
  type SeoKeywordTarget,
} from "@/lib/seo/keyword-strategy";
import { foldSeoText } from "@/lib/seo/score";

export type KeywordBand = "p1" | "p2" | "beyond";

export type KeywordBoardRow = {
  query: string;
  impressions: number;
  clicks: number;
  ctr: number;
  position: number;
  positionDelta: number | null;
  page: string;
  cluster: SeoCluster;
  clusterLabel: string;
  band: KeywordBand;
  isTarget: boolean;
};

export type KeywordTargetGap = SeoKeywordTarget & {
  found: boolean;
  query: string | null;
  position: number | null;
  impressions: number;
  clicks: number;
  page: string | null;
};

export type KeywordBoardPayload = {
  configured: boolean;
  connected: boolean;
  window: { start: string; end: string };
  rows: KeywordBoardRow[];
  targets: KeywordTargetGap[];
};

export function positionBand(position: number): KeywordBand {
  if (position > 0 && position <= 10) return "p1";
  if (position <= 20) return "p2";
  return "beyond";
}

export function queryMatchesTarget(query: string, target: string) {
  const q = foldSeoText(query);
  const t = foldSeoText(target);
  if (!q || !t) return false;
  if (q === t) return true;
  if (t.length >= 12 && q.includes(t)) return true;
  if (q.length >= 12 && t.includes(q)) return true;
  return false;
}

export function buildKeywordRows(
  current: SiteQueryRank[],
  previousByQuery: Map<string, number>,
): KeywordBoardRow[] {
  const targets = listSeoKeywordTargets();
  return current.map((row) => {
    const strategy = resolveSeoKeywordStrategy(row.page);
    const prev = previousByQuery.get(row.query);
    const isTarget = targets.some((target) => queryMatchesTarget(row.query, target.keyword));
    return {
      query: row.query,
      impressions: row.impressions,
      clicks: row.clicks,
      ctr: row.impressions ? Math.round((row.clicks / row.impressions) * 1000) / 10 : 0,
      position: row.position,
      positionDelta: typeof prev === "number" ? Math.round((row.position - prev) * 10) / 10 : null,
      page: row.page,
      cluster: strategy.cluster,
      clusterLabel: seoClusterLabel(strategy.cluster),
      band: positionBand(row.position),
      isTarget,
    };
  });
}

export function buildKeywordTargetGaps(rows: KeywordBoardRow[]): KeywordTargetGap[] {
  return listSeoKeywordTargets().map((target) => {
    const hits = rows
      .filter((row) => queryMatchesTarget(row.query, target.keyword))
      .sort((a, b) => a.position - b.position || b.impressions - a.impressions);
    const best = hits[0];
    return {
      ...target,
      found: Boolean(best),
      query: best?.query ?? null,
      position: best?.position ?? null,
      impressions: best?.impressions ?? 0,
      clicks: best?.clicks ?? 0,
      page: best?.page ?? null,
    };
  });
}
