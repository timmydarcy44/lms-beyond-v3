import { randomUUID } from "node:crypto";
import { generateJSON } from "@/lib/ai/openai-client";
import { loadSeoPage, seoScore } from "@/lib/seo/byound-seo";
import { seoDraftFromPage, type SeoDraftFields } from "@/lib/seo/draft";
import {
  effectiveFocusKeyword,
  resolveSeoKeywordStrategy,
  SEO_ORG_FACTS,
} from "@/lib/seo/keyword-strategy";
import { asPlainText, proposalViolatesSource } from "@/lib/seo/proposal-safety";
import type { SeoProposalField, SeoProposalRecord } from "@/lib/seo/proposals";
import { getServiceRoleClient } from "@/lib/supabase/server";

type CurrentInput = Partial<SeoDraftFields>;

function sourceCorpus(page: ReturnType<typeof seoDraftFromPage>, text: string, extra = "") {
  return [
    page.title,
    page.meta_description,
    page.h1,
    page.h2.join(" "),
    page.ai_summary,
    page.faq.map((item) => `${item.question} ${item.answer}`).join(" "),
    text,
    extra,
    SEO_ORG_FACTS,
  ].join("\n");
}

function parseFaq(raw: unknown): Array<{ question: string; answer: string }> {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const question = asPlainText(row.question);
    const answer = asPlainText(row.answer);
    return question && answer ? [{ question, answer }] : [];
  });
}

export async function generateSeoProposals(opts: {
  path: string;
  batchId?: string | null;
  current?: CurrentInput;
}): Promise<{ proposals: SeoProposalRecord[]; skipped: SeoProposalField[] }> {
  const published = await loadSeoPage(opts.path);
  const current: SeoDraftFields = {
    ...seoDraftFromPage(published),
    ...(published.draft ?? {}),
    ...opts.current,
  };
  const scored = seoScore({ ...published, ...current }, []);
  const failing = scored.checks.filter((item) => !item.passed).map((item) => item.message);
  const pageText = (published.headings_cache?.text ?? "").slice(0, 4000);
  const strategy = resolveSeoKeywordStrategy(opts.path);
  const keyword = effectiveFocusKeyword(opts.path, current.focus_keyword);
  const source = sourceCorpus(
    current,
    pageText,
    [keyword, strategy.primary, ...strategy.secondary, strategy.brief].join("\n"),
  );
  const clusterLabel =
    strategy.cluster === "cfa_local"
      ? "CFA / école locale (Caen et Le Havre)"
      : strategy.cluster === "of_national"
        ? "organisme de formation, France entière"
        : strategy.cluster === "cursus"
          ? "fiche cursus Byound School"
          : "page générique";
  const generated = await generateJSON(
    `Page publique Byound : https://www.byound.fr${opts.path === "/" ? "/" : opts.path}
Cluster SEO : ${clusterLabel}
Mot-clé principal OBLIGATOIRE (à placer dans le title ET la meta description) : ${keyword}
Mots-clés secondaires (à glisser si naturel) : ${strategy.secondary.join(" · ") || "—"}
À éviter : ${strategy.avoid.join(" · ") || "—"}
Formule de title : ${strategy.titlePattern} — le mot-clé en tête, la marque à la fin.
Brief stratégie : ${strategy.brief}
Titre actuel (trop générique s’il n’a pas le mot-clé) : ${current.title}
Description actuelle : ${current.meta_description}
Résumé IA actuel : ${current.ai_summary}
FAQ actuelle : ${JSON.stringify(current.faq)}
Contrôles en échec : ${failing.join(" | ") || "aucun"}
Faits établissement autorisés : ${SEO_ORG_FACTS}
Contenu réel de la page (extrait) :
${pageText || "(HTML non encore lu : s'appuyer sur les faits établissement et les champs ci-dessus, sans inventer)"}

Propose un JSON avec :
- focus_keyword : exactement « ${keyword} » sauf si un mot-clé plus précis est déjà dans le contenu
- title (50 à 60 caractères ESPACES COMPRIS, commence par le mot-clé ou un début de mot-clé, jamais un slogan de marque seul)
- meta_description (140 à 160 caractères, mot-clé au début, intention claire, vouvoiement)
- ai_summary (80 à 180 mots, vouvoiement, pour llms.txt, reprend le mot-clé)
- faq : 2 ou 3 objets { question, answer } utiles pour l’intention du mot-clé

Règles strictes :
- français vouvoiement, factuel
- n'inventez jamais de chiffres, de prix, de durées, de taux ou de promesses absents du contenu / des faits établissement
- pas de superlatif (n°1, garanti, 100%)
- ne pas prétendre délivrer un BTS. Sur /ecole et /alternative-bts-*, visez « BTS NDRC », « BTS MCO », « BTS GPME » (Caen, Le Havre) et les titres pro NTC, MEM, RPMS. Dites « même niveau (niveau 5, Bac+2) », jamais « équivalent au BTS » ni « vaut un BTS ».
- ne pas se présenter comme une école de commerce générique sans Caen, Le Havre ni métier
- cluster OF : pas de geo Caen ni Le Havre dans le title ; cluster CFA hub : Caen et Le Havre ; fiches cursus : Caen en title, Le Havre en meta si naturel
- chaque champ est une chaîne, jamais un objet imbriqué`,
    {
      type: "object",
      properties: {
        focus_keyword: { type: "string" },
        title: { type: "string" },
        meta_description: { type: "string" },
        ai_summary: { type: "string" },
        faq: {
          type: "array",
          items: { type: "object", properties: { question: { type: "string" }, answer: { type: "string" } } },
        },
      },
    },
    "Tu es le rédacteur SEO Byound. Tu suis la stratégie mots-clés (CFA Caen et Le Havre vs organisme de formation national vs fiches cursus). Tu n’écris jamais un slogan de marque à la place d’un title. Tu places le mot-clé principal dans le title et la meta. Tu ne cites que des faits fournis.",
  );
  if (!generated) throw new Error("Génération IA indisponible.");
  const row = generated as Record<string, unknown>;
  const candidates: Array<{ field: SeoProposalField; old_value: unknown; new_value: unknown; text: string }> = [];
  const focusKeyword = asPlainText(row.focus_keyword) || keyword;
  const title = asPlainText(row.title);
  const description = asPlainText(row.meta_description);
  const summary = asPlainText(row.ai_summary);
  const faq = parseFaq(row.faq).filter((item) => !proposalViolatesSource(`${item.question} ${item.answer}`, source));
  if (focusKeyword && focusKeyword !== current.focus_keyword) {
    candidates.push({
      field: "focus_keyword",
      old_value: current.focus_keyword,
      new_value: focusKeyword,
      text: focusKeyword,
    });
  }
  if (title && !proposalViolatesSource(title, source) && title !== current.title) {
    candidates.push({ field: "title", old_value: current.title, new_value: title, text: title });
  }
  if (description && !proposalViolatesSource(description, source) && description !== current.meta_description) {
    candidates.push({ field: "meta_description", old_value: current.meta_description, new_value: description, text: description });
  }
  if (summary && !proposalViolatesSource(summary, source) && summary !== current.ai_summary) {
    candidates.push({ field: "ai_summary", old_value: current.ai_summary, new_value: summary, text: summary });
  }
  if (faq.length >= 2) {
    candidates.push({ field: "faq", old_value: current.faq, new_value: faq, text: faq.map((item) => item.question).join(" ") });
  }
  const skipped: SeoProposalField[] = (
    ["focus_keyword", "title", "meta_description", "ai_summary", "faq"] as SeoProposalField[]
  ).filter((field) => !candidates.some((item) => item.field === field));
  const batchId = opts.batchId ?? randomUUID();
  const db = getServiceRoleClient();
  const proposals: SeoProposalRecord[] = [];
  for (const item of candidates) {
    const id = randomUUID();
    const record: SeoProposalRecord = {
      id,
      path: opts.path,
      batch_id: batchId,
      field: item.field,
      old_value: item.old_value,
      new_value: item.new_value,
      status: "pending",
    };
    if (db) {
      await db.from("seo_ai_proposals").insert({
        id,
        path: opts.path,
        batch_id: batchId,
        field: item.field,
        old_value: item.old_value,
        new_value: item.new_value,
        status: "pending",
      });
    }
    proposals.push(record);
  }
  return { proposals, skipped };
}
