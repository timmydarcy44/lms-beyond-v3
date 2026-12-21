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

SYNTHÈSE (champ synthesis, obligatoire, max 3 courts paragraphes) :
1) faits — grille comprise (citer critères et notes réelles) ; 2) accords / souhaits ; 3) prochaines étapes. Sans grille, texte seul.

GRILLE D'ÉVALUATION :
Transcris CHAQUE ligne dans evaluation_grid. Case cochée, note, lettre, « acquis / en cours / non acquis » = score.
N'invente aucune note. level = "gap" si faible / à améliorer / non acquis ; "strength" si fort / acquis ; "ok" sinon.
grid_insights.gaps = tous les critères faibles. strengths = critères solides.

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

export const INTERVIEW_ACTION_PLAN_PROMPT = `À partir du compte rendu et de la grille déjà extraite, produisez UNIQUEMENT un plan d'action exhaustif (JSON).
Vouvoiement. N'inventez aucune note. Recopiez tous les engagements du texte. Une mission concrète par critère faible, avec description (critère + note + preuve). Formations pour les compétences à renforcer. Objectifs mesurables si un chiffre existe.
Interdit de renvoyer 1 ou 2 items si le document contient une grille ou plusieurs sujets.
JSON : { "objectives": [{"title","metric","target","description","due_date"}], "missions": [{"title","description","due_date","owner"}], "training_needs": [{"title","description","due_date"}] }`;

const LEVELS = new Set(["strength", "ok", "gap"]);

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
    if (!criterion) continue;
    const levelRaw = String(row.level ?? "").trim().toLowerCase();
    out.push({
      criterion,
      score: row.score == null || row.score === "" ? null : String(row.score).trim(),
      scale: row.scale == null || row.scale === "" ? null : String(row.scale).trim(),
      comment: row.comment == null || row.comment === "" ? null : String(row.comment).trim(),
      level: LEVELS.has(levelRaw) ? (levelRaw as InterviewGridRow["level"]) : null,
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
    synthesis: row.synthesis ? String(row.synthesis).trim() : row.summary ? String(row.summary).trim() : null,
    evaluation_grid: gridRows(row.evaluation_grid ?? row.grille ?? row.grid),
    grid_insights: {
      strengths: asStringList(insights.strengths),
      gaps: asStringList(insights.gaps),
      summary: insights.summary ? String(insights.summary).trim() : null,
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
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;/gi, " ")
          .replace(/\s+/g, " ")
          .trim(),
      );
      return cells.filter(Boolean).join(" | ");
    }).filter(Boolean);
    if (!rows.length) return "\n";
    return `\n[GRILLE]\n${rows.join("\n")}\n[/GRILLE]\n`;
  });
}

export const INTERVIEW_VISION_PROMPT = `Extrais tout le texte visible de ce compte rendu d'entretien.
S'il y a une grille d'évaluation (tableau de compétences, notes, cases cochées, barème, smileys, acquis/non acquis), transcris-la en tableau Markdown :
Critère | Note | Échelle | Commentaire
Une ligne par critère. Indique les cases cochées. Si une cellule est illisible, écris [illisible] — n'invente aucune note.
Préserve les sauts de ligne. Retourne uniquement le texte, sans préambule.`;
