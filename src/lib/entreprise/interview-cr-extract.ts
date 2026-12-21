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
  objectives: Array<{ title: string; metric: string | null; target: number | null }>;
  missions: Array<{ title: string; description: string | null }>;
  training_needs: Array<{ title: string }>;
};

export const INTERVIEW_EXTRACT_PROMPT = `Tu lis un compte rendu d'entretien RH déjà réalisé. Tu dois TOUJOURS produire deux livrables : une synthèse ET un plan d'action.
N'invente jamais un champ : si tu ne le trouves pas, mets null ou [].
Ne recopie jamais d'email, de téléphone ou d'adresse.
Tutoiement interdit : vouvoiement, registre professionnel.
Ne propose JAMAIS de recréer, modifier ou remplacer un test DISC, IDMC ou soft skills : ces résultats existent déjà et doivent seulement orienter le plan.
Types possibles : entretien_professionnel, entretien_parcours, entretien_annuel, point_etape.

SYNTHÈSE (champ synthesis, obligatoire) :
Rédige 3 courts paragraphes : 1) faits — y compris la grille d'évaluation si elle existe (citer les critères et les notes réelles) ; 2) accords / souhaits ; 3) prochaines étapes. Sans grille, appuie-toi uniquement sur le texte. N'invente aucune note.

GRILLE D'ÉVALUATION (obligatoire si elle est dans le document) :
Le document peut contenir une grille, une matrice ou un tableau de compétences (critères, notes, cases cochées, barème, commentaires).
- Transcris CHAQUE ligne de la grille dans evaluation_grid. Une case cochée, une note chiffrée, une lettre (A/B/C), « acquis / en cours / non acquis » ou un smiley comptent comme un score.
- N'invente aucune note : si une cellule est illisible, score = null.
- level = "gap" si le critère est faible / à améliorer / non acquis / en dessous du attendu ; "strength" s'il est fort / acquis / au-dessus ; "ok" sinon.
- grid_insights.gaps = enseignements des critères faibles (faits du document, pas des conseils inventés).
- grid_insights.strengths = critères solides cités dans la grille.
- Le plan d'action DOIT s'appuyer sur ces écarts : chaque gap important devient une mission ou une formation, en citant le critère et la note dans description. Sans grille, evaluation_grid = [] et tu restes sur le texte.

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
  "objectives": [{"title": string, "metric": string|null, "target": number|null}],
  "missions": [{"title": string, "description": string|null}],
  "training_needs": [{"title": string}]
}`;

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
        out[key] = v == null || v === "" ? null : v;
      }
      return out;
    })
    .filter(Boolean);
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
    objectives: titledList(row.objectives, ["title", "metric", "target"]) as InterviewExtract["objectives"],
    missions: titledList(row.missions, ["title", "description"]) as InterviewExtract["missions"],
    training_needs: titledList(row.training_needs, ["title"]) as InterviewExtract["training_needs"],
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
