import type {
  TrainingInstructor,
  TrainingPageBlock,
  TrainingProgramSection,
  TrainingSessionRow,
} from "@/lib/training-courses/cms-types";

export type TrainingCourseProgramStep = {
  title: string;
  duration: string;
};

export type TrainingCourseFaqItem = {
  q: string;
  a: string;
};

export type TrainingCourseRow = {
  id: string;
  slug: string;
  title: string;
  short_description: string | null;
  long_description: string | null;
  domain: string | null;
  cover_url: string | null;
  duration: string | null;
  level: string | null;
  formats: string[] | null;
  objectives: string[] | null;
  skills: string[] | null;
  program: TrainingCourseProgramStep[] | null;
  prerequisites: string | null;
  audience: string[] | null;
  intra_price: number | null;
  inter_price: number | null;
  max_intra_participants: number | null;
  badge_name: string | null;
  meta_description: string | null;
  seo_tags: string[] | null;
  faq: TrainingCourseFaqItem[] | null;
  why_choose: string[] | null;
  instructors: TrainingInstructor[] | null;
  badge_class_id: string | null;
  program_structure: TrainingProgramSection[] | null;
  /** Formation LMS liée (créée depuis le programme catalogue). */
  lms_course_id?: string | null;
  page_blocks: TrainingPageBlock[] | null;
  sessions: TrainingSessionRow[] | null;
  benefits: string[] | null;
  case_studies: string[] | null;
  deliverables: string[] | null;
  methodology: string[] | null;
  illustrations: string[] | null;
  trainer_id: string | null;
  trainer_name: string | null;
  trainer_headline: string | null;
  trainer_photo_url: string | null;
  is_active: boolean | null;
  /** Compte client si formation Sur-mesure ; null = catalogue public. */
  organization_id?: string | null;
  /** catalogue | surmesure | module */
  source?: "catalogue" | "surmesure" | "module" | null;
  /** Besoins spécifiques / adaptations (Qualiopi). */
  specific_needs?: string | null;
  /** Qualiopi ind.1 — type de reconnaissance. */
  recognition_type?: string | null;
  recognition_detail?: string | null;
  /** Qualiopi ind.1 — modalité pédagogique structurée. */
  pedagogical_modality?: string | null;
  pedagogical_modality_detail?: string | null;
  /** Qualiopi ind.1 — modalités de financement (texte). */
  financing_modalities?: string | null;
  /** Qualiopi ind.1 — afficher « Sur devis » si true. */
  price_on_quote?: boolean | null;
  /** Qualiopi ind.2 — surcharge méthode de calcul des indicateurs. */
  results_method_override?: string | null;
  /** Contact référent affiché (ex. « Jessica Contentin — jessica@… »). */
  contact_referent?: string | null;
  /** Référent handicap affiché (surcharge de la constante site). */
  handicap_referent?: string | null;
  /**
   * Indicateurs qualité par clé (satisfaction, success, dropout, recommendation, completion).
   * Shape : { value: number|null, period?: string|null, respondents?: number|null }
   */
  quality_indicators?: Record<
    string,
    { value: number | null; period?: string | null; respondents?: number | null }
  > | null;
  /** Surfaces catalogue : entreprise, particulier, reconversion (null = toutes). */
  catalog_surfaces?: string[] | null;
  /** Thématique hero Business (ia | management | vente | diagnostic…). */
  thematique?: string | null;
  accroche_courte?: string | null;
  media_video_url?: string | null;
  media_poster_url?: string | null;
  ordre_hero?: number | null;
  afficher_dans_hero_business?: boolean | null;
  afficher_dans_hero_particuliers?: boolean | null;
  ordre_hero_particuliers?: number | null;
  mise_en_avant?: boolean | null;
  cpf_eligible?: boolean | null;
  cpf_code?: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type TrainingSkillRow = {
  skill: string;
  level: number;
  evaluation: string;
  recognition: string;
};

export type TrainingCoursePublic = TrainingCourseRow & {
  rating: number;
  companies_count: number;
  price_label: string;
  skill_rows?: TrainingSkillRow[] | null;
};

export const EDGE_ONLINE_EXTERNAL_URL = "https://www.byound.fr/online";

export const TRAINING_FORMATION_BASE_PATH = "/business/formations";
