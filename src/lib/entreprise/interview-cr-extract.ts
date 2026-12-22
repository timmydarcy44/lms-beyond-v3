export type InterviewGridRow = {
  criterion: string;
  score: string | null;
  scale: string | null;
  comment: string | null;
  level: "strength" | "ok" | "gap" | null;
};

export type InterviewExtract = {
  type: string | null;
  date: string | null;
  manager_name: string | null;
  wishes: string | null;
  signed: boolean | null;
  synthesis: string | null;
  evaluation_grid: InterviewGridRow[];
  grid_insights: {
    strengths: string[];
    gaps: string[];
    summary: string | null;
  };
  objectives: Array<{
    title: string;
    metric: string | null;
    target: number | null;
    description: string | null;
    due_date: string | null;
  }>;
  missions: Array<{
    title: string;
    description: string | null;
    due_date: string | null;
    owner: string | null;
  }>;
  training_needs: Array<{ title: string; description: string | null; due_date: string | null }>;
};

export const INTERVIEW_EXTRACT_PROMPT = `Tu lis un compte rendu d'entretien RH déjà réalisé. Deux livrables : une synthèse COURTE, et un plan d'action EXHAUSTIF (c'est le livrable principal).
N'invente jamais une note, un score, un nom, une date d'entretien absente du texte.
Ne recopie jamais d'email, de téléphone ou d'adresse.
Tutoiement interdit : vouvoiement, registre professionnel.
Ne propose JAMAIS de recréer, modifier ou remplacer un test DISC, IDMC ou soft skills : ces résultats existent déjà et peuvent seulement orienter une action.
Types possibles : entretien_professionnel, entretien_parcours, entretien_annuel, point_etape.

SYNTHÈSE (champ synthesis, obligatoire, max 3 courts paragraphes, TEXTE BRUT) :
Aucun markdown : pas de **, *, __, #, puces. Pas le mot « cible ».
1) faits — partir de la grille : citer chaque critère et son niveau réel ; 2) accords / souhaits ; 3) prochaines étapes liées aux écarts.
Interdit d'écrire que la grille est vide, non remplie ou non renseignée si evaluation_grid contient des lignes.

GRILLE D'ÉVALUATION :
Transcris CHAQUE ligne dans evaluation_grid.
COLONNE « Cible » / « Attendu » / « Niveau attendu » : ce n'est PAS une note (c'est le niveau de poste). Ignore-la. N'écris jamais « cible » dans score, comment, synthesis ou summary.
La note = la COLONNE D'ÉVALUATION cochée (Non acquis, En cours, Acquis, Maîtrisé, smileys, 1-4, A-D). Croix, rond plein, smiley, coche, ou pictogramme « cible » DANS une de ces colonnes = cette colonne est la note. score = le libellé (ex. « Maîtrisé »), jamais « X », jamais « cible », jamais null s'il y a une case.
Autres scores valides : 2/5, B, « à améliorer ». N'invente aucune case.
level = "gap" si Non acquis / à améliorer / faible ; "strength" si Maîtrisé / Acquis / fort ; "ok" si En cours.
grid_insights.gaps = tous les critères faibles. strengths = critères solides. summary ne parle jamais de cibles ni d'une grille vide.

PLAN D'ACTION (obligatoire, exhaustif — pas un résumé) :
Ce n'est PAS « une action par grand thème ». Tu dois vider le document.
1) Recopie TOUTES les actions, objectifs, formations, tutorats, points de suivi, engagements déjà écrits dans le CR (reformule en titre clair, conserve le fond).
2) Pour CHAQUE critère en gap : une mission concrète (qui fait quoi, avec qui, preuve attendue) + une formation si le texte ou le critère le justifie. Cite le critère et la note dans description.
3) Pour les souhaits (mobilité, évolution, VAE, certification, temps de travail, outils, organisation, santé) : une ligne d'objectif ou de mission chacun.
4) Ajoute un point de suivi / prochain rendez-vous s'il est mentionné ou si un écart le nécessite (due_date).
5) Objectifs : titre + métrique si un chiffre existe dans le CR, sinon metric null. description = résultat attendu.
6) Formations : intitulé + description (pourquoi, lié à quel écart).
7) Volume attendu : au minimum 1 item par gap + tous les engagements du texte. Un CR avec grille doit produire plusieurs missions ET des formations si des compétences sont à renforcer. Interdit de s'arrêter à 1 ou 2 lignes.
8) due_date au format YYYY-MM-DD si une échéance est écrite (« 30 jours », « juin », « avant le… ») ; sinon null. owner = manager, collaborateur, RH, tuteur si c'est dit.
Tu n'inventes pas d'actions hors sujet. Tu traduis tout ce qui est dans le CR et dans la grille en items suivables.

JSON :
{
  "synthesis": string,
  "type": string|null,
  "date": "YYYY-MM-DD"|null,
  "manager_name": string|null,
  "wishes": string|null,
  "signed": boolean|null,
  "evaluation_grid": [{"criterion": string, "score": string|null, "scale": string|null, "comment": string|null, "level": "strength"|"ok"|"gap"|null}],
  "grid_insights": {"strengths": [string], "gaps": [string], "summary": string|null},
  "objectives": [{"title": string, "metric": string|null, "target": number|null, "description": string|null, "due_date": "YYYY-MM-DD"|null}],
  "missions": [{"title": string, "description": string|null, "due_date": "YYYY-MM-DD"|null, "owner": string|null}],
  "training_needs": [{"title": string, "description": string|null, "due_date": "YYYY-MM-DD"|null}]
}`;

export const INTERVIEW_GRID_PROMPT = `Tu lis UNIQUEMENT la grille d'évaluation d'un compte rendu RH.
COLONNE « Cible » / « Attendu » / « Niveau attendu » : ignore-la. Ce n'est pas une note. N'écris jamais le mot cible.
Pour chaque critère, score = le nom de la colonne d'évaluation cochée (Non acquis, En cours, Acquis, Maîtrisé) ou la note chiffrée. Une croix, un rond, un smiley ou un pictogramme dans une colonne = cette colonne.
N'invente aucune case. JSON uniquement, sans markdown :
{ "evaluation_grid": [{"criterion": string, "score": string|null, "scale": string|null, "comment": string|null, "level": "strength"|"ok"|"gap"|null}], "grid_insights": {"strengths": [string], "gaps": [string], "summary": string|null} }`;

export const INTERVIEW_ACTION_PLAN_PROMPT = `À partir du compte rendu et de la grille déjà extraite, produisez UNIQUEMENT un plan d'action exhaustif (JSON).
Vouvoiement. N'inventez aucune note. Recopiez tous les engagements du texte. Une mission concrète par critère faible, avec description (critère + note + preuve). Formations pour les compétences à renforcer. Objectifs mesurables si un chiffre existe.
Interdit de renvoyer 1 ou 2 items si le document contient une grille ou plusieurs sujets.
JSON : { "objectives": [{"title","metric","target","description","due_date"}], "missions": [{"title","description","due_date","owner"}], "training_needs": [{"title","description","due_date"}] }`;

const LEVELS = new Set(["strength", "ok", "gap"]);

function foldFr(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function pickString(row: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key];
    if (value == null || value === "") continue;
    if (typeof value === "boolean") return value ? "oui" : null;
    const text = String(value).trim();
    if (text) return text;
  }
  return null;
}

/** Traduit une case cochée / un libellé RH en score affichable, sans inventer de note chiffrée. */
export function interpretGridMark(
  raw: string | null,
  extra?: string | null,
): { score: string | null; level: InterviewGridRow["level"] } {
  const originalRaw = String(raw ?? "").trim() || null;
  const original = isCibleToken(originalRaw) ? null : originalRaw;
  const extraClean = isCibleToken(extra) ? null : extra;
  const blob = foldFr([original, extraClean].filter(Boolean).join(" "));
  if (!blob) return { score: original, level: null };

  if (/non\s*acquis|non\s*maitris|insuffisant|a\s*amelior|a\s*renforcer|ecart|faible|non\s*atteint/.test(blob)) {
    return { score: markScore(original, "Non acquis"), level: "gap" };
  }
  if (/en\s*cours|partiel|consolider|progress/.test(blob)) {
    return { score: markScore(original, "En cours"), level: "ok" };
  }
  if (/maitris|expert|excellent|depasse|tres\s*bon/.test(blob)) {
    return { score: markScore(original, "Maîtrisé"), level: "strength" };
  }
  if (/\bacquis\b|\batteint\b|conforme|satisfaisant|valide/.test(blob)) {
    return { score: markScore(original, "Acquis"), level: "strength" };
  }

  const numeric = original?.match(/(\d+(?:[.,]\d+)?)\s*(?:\/|sur)\s*(\d+)/i);
  if (numeric) {
    const a = Number(numeric[1].replace(",", "."));
    const b = Number(numeric[2]);
    const ratio = b > 0 ? a / b : null;
    const level = ratio == null ? null : ratio <= 0.4 ? "gap" : ratio >= 0.75 ? "strength" : "ok";
    return { score: original, level };
  }

  if (original && !/^(x+|oui|ok|v|1|true|cochee?|✓|✔)$/i.test(original)) {
    return { score: original, level: null };
  }
  return { score: original && !/^(x+|oui|ok|v|1|true|cochee?|✓|✔)$/i.test(original) ? original : null, level: null };
}

function markScore(original: string | null, label: string) {
  if (!original || isCibleToken(original)) return label;
  if (/^\d/.test(original) || /[\/]/.test(original)) return original;
  return label;
}

function isCibleToken(value: string | null | undefined) {
  if (!value) return false;
  return /^(cibles?|attendu[es]?|niveau attendu|requis)$/.test(foldFr(value));
}

function isHeaderCriterion(value: string) {
  return /^(critere|criteres|competence|competences|cible|cibles|note|notes|echelle|maitrise|non acquis|en cours|acquis|evaluation)$/.test(
    foldFr(value),
  );
}

function isCibleHeader(value: string) {
  return /cible|attendu|niveau attendu/.test(foldFr(value));
}

function headerLevel(value: string): { score: string; level: InterviewGridRow["level"] } | null {
  const blob = foldFr(value);
  if (blob.length > 28) return null;
  if (/non\s*acquis|insuffisant/.test(blob)) return { score: "Non acquis", level: "gap" };
  if (/en\s*cours|partiel/.test(blob)) return { score: "En cours", level: "ok" };
  if (/maitris|excellent|expert/.test(blob)) return { score: "Maîtrisé", level: "strength" };
  if (/\bacquis\b|\batteint\b/.test(blob)) return { score: "Acquis", level: "strength" };
  return null;
}

function cellIsChecked(value: string) {
  const t = value.trim();
  if (!t) return false;
  if (/<img/i.test(t)) return true;
  const folded = foldFr(t);
  if (isCibleHeader(folded) && !headerLevel(folded)) return true;
  return /^(x+|oui|ok|v|1|true|cochee?|✓|✔|☑|☒|●|■|◆|◉|⬤|o|ø)$/i.test(t);
}

function splitPipeCells(line: string) {
  const raw = line.split("|").map((cell) => cell.trim());
  if (raw.length && raw[0] === "") raw.shift();
  if (raw.length && raw[raw.length - 1] === "") raw.pop();
  return raw;
}

function sameCriterion(a: string, b: string) {
  const left = foldFr(a);
  const right = foldFr(b);
  if (!left || !right) return false;
  if (left === right) return true;
  return left.includes(right.slice(0, 16)) || right.includes(left.slice(0, 16));
}

export function stripSynthesisMarkup(text: string | null | undefined) {
  if (!text) return null;
  const cleaned = text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1$2")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/`+/g, "")
    .replace(/\bcibles?\b/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned || null;
}

export function synthesisClaimsEmptyGrid(text: string | null | undefined) {
  const folded = foldFr(text ?? "");
  if (!folded) return false;
  return /grille.{0,50}(pas |non )?(rempli|renseign|vide|absent)/.test(folded) || /aucun.{0,24}(note|niveau|evaluation)/.test(folded);
}

export function parseGridTables(source: string): InterviewGridRow[] {
  const lines = String(source ?? "").split(/\n/);
  const out: InterviewGridRow[] = [];
  let headers: string[] | null = null;
  for (const line of lines) {
    if (!line.includes("|")) {
      headers = null;
      continue;
    }
    const cells = splitPipeCells(line);
    if (!cells.length || cells.every((cell) => /^[-:]+$/.test(cell))) continue;
    const blob = foldFr(cells.join(" "));
    if (/critere|competence|non acquis|en cours|maitris|\bacquis\b|cible|note|echelle/.test(blob) && cells.length >= 3) {
      const asHeader = cells.filter((cell) => isHeaderCriterion(cell) || isCibleHeader(cell) || headerLevel(cell) || /note|echelle|evaluation/.test(foldFr(cell)));
      if (asHeader.length >= 2 || isHeaderCriterion(cells[0] ?? "") || isCibleHeader(cells[cells.length - 1] ?? "")) {
        headers = cells;
        continue;
      }
    }
    if (!headers && cells.length === 2 && !isHeaderCriterion(cells[0] ?? "")) {
      const interpreted = interpretGridMark(cells[1], null);
      if (interpreted.score && !isCibleToken(interpreted.score)) {
        out.push({
          criterion: cells[0],
          score: interpreted.score,
          scale: null,
          comment: null,
          level: interpreted.level,
        });
      }
      continue;
    }
    if (!headers || cells.length < 2) continue;
    const criterion = cells[0]?.trim() ?? "";
    if (!criterion || isHeaderCriterion(criterion)) continue;
    let score: string | null = null;
    let level: InterviewGridRow["level"] = null;
    let comment: string | null = null;
    for (let i = 1; i < Math.max(headers.length, cells.length); i += 1) {
      const header = headers[i] ?? "";
      const cell = cells[i] ?? "";
      if (isCibleHeader(header)) continue;
      const mapped = headerLevel(header);
      if (mapped && cellIsChecked(cell)) {
        score = mapped.score;
        level = mapped.level;
        continue;
      }
      const asLevel = headerLevel(cell);
      if (asLevel && !cellIsChecked(cell) && cell.length > 2) {
        score = asLevel.score;
        level = asLevel.level;
        continue;
      }
      const interpreted = interpretGridMark(cell, header);
      if (interpreted.score && !isCibleToken(interpreted.score) && !score) {
        score = interpreted.score;
        level = interpreted.level;
      } else if (cell && !cellIsChecked(cell) && !mapped && foldFr(cell) !== foldFr(criterion)) {
        comment = comment || cell;
      }
    }
    if (!score && cells.slice(1).some((cell) => headerLevel(cell))) {
      const hit = cells.slice(1).map((cell) => headerLevel(cell)).find(Boolean);
      if (hit) {
        score = hit.score;
        level = hit.level;
      }
    }
    out.push({ criterion, score, scale: null, comment, level });
  }
  return out;
}

export function interviewTextLacksGridScores(text: string) {
  const folded = foldFr(text);
  const looksLikeGrid =
    /grille|evaluation|competence|critere|service client|logement social/.test(folded) ||
    (text.match(/\|/g) ?? []).length >= 6;
  if (!looksLikeGrid) return false;
  const parsed = parseGridTables(text);
  if (parsed.some((row) => row.score && !isCibleToken(row.score))) return false;
  return !/\d+\s*(?:\/|sur)\s*\d+/.test(folded);
}

export function gridScoresMissing(extract: InterviewExtract) {
  const rows = extract.evaluation_grid.filter((row) => !isHeaderCriterion(row.criterion));
  if (!rows.length) return false;
  const scored = rows.filter((row) => row.score && !isCibleToken(row.score));
  return scored.length < Math.ceil(rows.length * 0.5);
}

export function enrichGridFromSource(extract: InterviewExtract, source: string): InterviewExtract {
  const parsed = parseGridTables(source);
  if (!parsed.length && !extract.evaluation_grid.length) return extract;
  const rows = (extract.evaluation_grid.length ? extract.evaluation_grid : parsed).map((row) => {
    if (row.score && !isCibleToken(row.score)) return row;
    const hit = parsed.find((item) => sameCriterion(item.criterion, row.criterion) && item.score);
    return hit ? { ...row, score: hit.score, level: hit.level ?? row.level, comment: row.comment || hit.comment } : { ...row, score: isCibleToken(row.score) ? null : row.score };
  });
  return {
    ...extract,
    evaluation_grid: rows.filter((row) => !isHeaderCriterion(row.criterion)),
    grid_insights: insightsFromRows(rows, extract.grid_insights),
  };
}

export function mergeGridIntoExtract(base: InterviewExtract, extra: unknown): InterviewExtract {
  const add = normalizeInterviewExtract(extra);
  if (!add.evaluation_grid.length) return base;
  if (!base.evaluation_grid.length) {
    return { ...base, evaluation_grid: add.evaluation_grid, grid_insights: insightsFromRows(add.evaluation_grid, add.grid_insights) };
  }
  const rows = base.evaluation_grid.map((row) => {
    if (row.score && !isCibleToken(row.score)) return row;
    const hit =
      add.evaluation_grid.find((item) => sameCriterion(item.criterion, row.criterion) && item.score) ??
      add.evaluation_grid.find((item) => sameCriterion(item.criterion, row.criterion));
    return hit?.score ? { ...row, score: hit.score, level: hit.level ?? row.level, comment: row.comment || hit.comment } : row;
  });
  return { ...base, evaluation_grid: rows, grid_insights: insightsFromRows(rows, add.grid_insights.summary ? add.grid_insights : base.grid_insights) };
}

function insightsFromRows(
  rows: InterviewGridRow[],
  prev: InterviewExtract["grid_insights"],
): InterviewExtract["grid_insights"] {
  const strengths = rows.filter((row) => row.level === "strength").map((row) => row.criterion);
  const gaps = rows.filter((row) => row.level === "gap").map((row) => row.criterion);
  const summary = prev.summary && !synthesisClaimsEmptyGrid(prev.summary) ? stripSynthesisMarkup(prev.summary) : null;
  return { strengths: strengths.length ? strengths : prev.strengths, gaps: gaps.length ? gaps : prev.gaps, summary };
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").trim()).filter(Boolean);
}

function gridRows(value: unknown): InterviewGridRow[] {
  if (!Array.isArray(value)) return [];
  const out: InterviewGridRow[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const criterion = String(row.criterion ?? row.title ?? row.name ?? row.label ?? "").trim();
    if (!criterion || isHeaderCriterion(criterion)) continue;
    const comment = pickString(row, ["comment", "commentaire", "remarks"]);
    const rawScore = pickString(row, [
      "score",
      "note",
      "rating",
      "appreciation",
      "niveau",
      "level_label",
      "maitrise",
      "mastery",
      "statut",
      "result",
      "value",
    ]);
    const interpreted = interpretGridMark(rawScore, comment);
    const levelRaw = String(row.level ?? "").trim().toLowerCase();
    let level = LEVELS.has(levelRaw) ? (levelRaw as InterviewGridRow["level"]) : interpreted.level;
    if (!level && interpreted.level) level = interpreted.level;
    let score = interpreted.score && !isCibleToken(interpreted.score) ? interpreted.score : null;
    if (!score && level === "gap") score = "Non acquis";
    if (!score && level === "strength") score = "Acquis";
    if (!score && level === "ok") score = "En cours";
    out.push({
      criterion,
      score,
      scale: pickString(row, ["scale", "echelle"]),
      comment,
      level,
    });
  }
  return out;
}

function titledList(value: unknown, keys: string[]) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const title = String(obj.title ?? obj.name ?? "").trim();
      if (!title) return null;
      const out: Record<string, unknown> = { title };
      for (const key of keys) {
        if (key === "title") continue;
        const v = obj[key];
        if (key === "target") {
          const n = typeof v === "number" ? v : Number(v);
          out[key] = Number.isFinite(n) ? n : null;
          continue;
        }
        if (key === "due_date") {
          const d = String(v ?? "").slice(0, 10);
          out[key] = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
          continue;
        }
        out[key] = v == null || v === "" ? null : String(v).trim();
      }
      return out;
    })
    .filter(Boolean);
}

function titleKey(title: string) {
  return title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}

export function actionPlanItemCount(extract: Pick<InterviewExtract, "objectives" | "missions" | "training_needs">) {
  return extract.objectives.length + extract.missions.length + extract.training_needs.length;
}

export function mergeActionPlan(
  base: InterviewExtract,
  extra: unknown,
): InterviewExtract {
  const add = normalizeInterviewExtract(extra);
  const seenObj = new Set(base.objectives.map((row) => titleKey(row.title)));
  const seenMis = new Set(base.missions.map((row) => titleKey(row.title)));
  const seenTr = new Set(base.training_needs.map((row) => titleKey(row.title)));
  return {
    ...base,
    objectives: [
      ...base.objectives,
      ...add.objectives.filter((row) => {
        const key = titleKey(row.title);
        if (seenObj.has(key)) return false;
        seenObj.add(key);
        return true;
      }),
    ],
    missions: [
      ...base.missions,
      ...add.missions.filter((row) => {
        const key = titleKey(row.title);
        if (seenMis.has(key)) return false;
        seenMis.add(key);
        return true;
      }),
    ],
    training_needs: [
      ...base.training_needs,
      ...add.training_needs.filter((row) => {
        const key = titleKey(row.title);
        if (seenTr.has(key)) return false;
        seenTr.add(key);
        return true;
      }),
    ],
  };
}

export function gridLine(row: InterviewGridRow) {
  return row.score && !isCibleToken(row.score) ? `${row.criterion} : ${row.score}` : row.criterion;
}

export function synthesisMissesGrid(extract: InterviewExtract) {
  if (!extract.evaluation_grid.length) return !extract.synthesis;
  const text = foldFr(extract.synthesis ?? "");
  if (!text) return true;
  const hits = extract.evaluation_grid.filter((row) => {
    const key = foldFr(row.criterion).slice(0, 10);
    return key.length >= 4 && text.includes(key);
  });
  return hits.length < Math.min(2, extract.evaluation_grid.length);
}

export function composeGridSynthesis(extract: InterviewExtract) {
  const rows = extract.evaluation_grid;
  if (!rows.length) return extract.synthesis;
  const facts = rows.map((row) => gridLine(row)).join(" ; ");
  const strengths = rows.filter((row) => row.level === "strength").map((row) => row.criterion);
  const gaps = rows.filter((row) => row.level === "gap").map((row) => row.criterion);
  const accords = extract.wishes ? `Accords / souhaits : ${extract.wishes}` : "Accords : ceux consignés dans le compte rendu.";
  const next =
    gaps.length > 0
      ? `Prochaines étapes : travailler ${gaps.join(", ")}, en s’appuyant sur ${strengths.join(", ") || "les points déjà solides"}.`
      : "Prochaines étapes : suivre les engagements du compte rendu.";
  return `Faits (grille) : ${facts}.\n${accords}\n${next}`;
}

export function actionPlanLooksThin(extract: InterviewExtract) {
  const gaps = extract.evaluation_grid.filter((row) => row.level === "gap").length;
  const items = actionPlanItemCount(extract);
  if (items < 4) return true;
  if (gaps >= 3 && extract.missions.length < gaps) return true;
  const described = extract.missions.filter((row) => (row.description ?? "").length > 40).length;
  return extract.missions.length > 0 && described === 0;
}

export function normalizeInterviewExtract(raw: unknown): InterviewExtract {
  const row = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const insights =
    row.grid_insights && typeof row.grid_insights === "object"
      ? (row.grid_insights as Record<string, unknown>)
      : {};
  return {
    type: row.type ? String(row.type) : null,
    date: row.date ? String(row.date).slice(0, 10) : null,
    manager_name: row.manager_name ? String(row.manager_name) : null,
    wishes: row.wishes ? String(row.wishes) : null,
    signed: typeof row.signed === "boolean" ? row.signed : null,
    synthesis: stripSynthesisMarkup(
      row.synthesis ? String(row.synthesis).trim() : row.summary ? String(row.summary).trim() : null,
    ),
    evaluation_grid: gridRows(row.evaluation_grid ?? row.grille ?? row.grid),
    grid_insights: {
      strengths: asStringList(insights.strengths),
      gaps: asStringList(insights.gaps),
      summary:
        insights.summary && !synthesisClaimsEmptyGrid(String(insights.summary))
          ? stripSynthesisMarkup(String(insights.summary).trim())
          : null,
    },
    objectives: titledList(row.objectives, ["title", "metric", "target", "description", "due_date"]) as InterviewExtract["objectives"],
    missions: titledList(row.missions, ["title", "description", "due_date", "owner"]) as InterviewExtract["missions"],
    training_needs: titledList(row.training_needs, ["title", "description", "due_date"]) as InterviewExtract["training_needs"],
  };
}

/** Convertit les tableaux HTML (Word) en lignes Critère | Note, sans parser DOM. */
export function htmlTablesToMarkdown(html: string): string {
  return String(html ?? "").replace(/<table[\s\S]*?<\/table>/gi, (table) => {
    const rows = [...table.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((match) => {
      const cells = [...match[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) =>
        cell[1]
          .replace(/<img[^>]*>/gi, "X")
          .replace(/☑|☒|✓|✔|●|■|◆|◉/g, "X")
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;/gi, " ")
          .replace(/\s+/g, " ")
          .trim(),
      );
      if (!cells.some(Boolean)) return "";
      return cells.join(" | ");
    }).filter(Boolean);
    if (!rows.length) return "\n";
    return `\n[GRILLE]\n${rows.join("\n")}\n[/GRILLE]\n`;
  });
}

export const INTERVIEW_VISION_PROMPT = `Extrais tout le texte visible de ce compte rendu d'entretien.
S'il y a une grille d'évaluation, transcris-la en tableau Markdown avec TOUTES les colonnes, y compris les cases vides :
Critère | Non acquis | En cours | Acquis | Maîtrisé | (autres colonnes)
Une ligne par critère. Mets X dans la colonne d'évaluation cochée (croix, rond, smiley, pictogramme).
Ignore la colonne Cible / Attendu : ce n'est pas une note. N'écris jamais le mot cible.
Si les colonnes ont d'autres noms, Note = le libellé de la colonne cochée (ex. Maîtrisé), jamais une croix seule.
Si une cellule est illisible, écris [illisible] — n'invente aucune note.
Préserve les sauts de ligne. Retourne uniquement le texte, sans préambule.`;
