import type { FormationProposal } from "@/lib/expert/formation-proposals";
import { firstSentence, stripMarkdownCopy } from "@/lib/expert/plain-copy";
import {
  outcomeLevelLabel,
  PROPOSAL_ATTESTATION_LABEL,
  skillRowsForPublic,
} from "@/lib/expert/proposal-pedagogy";
import {
  catalogDurationFromDays,
  durationLabelFromDays,
  EXPERT_RECOMMENDED_DAYS,
  priceFromDays,
} from "@/lib/expert/proposal-program";
import {
  QUALIOPI_FINANCING_DEFAULT,
  QUALIOPI_HANDICAP_REFERENT_LINE,
  QUALIOPI_PUBLIC_CONTACT_LINE,
} from "@/lib/qualiopi/public-copy";
import { formatQualiopiTariff, pedagogicalModalityLabel } from "@/lib/training-courses/qualiopi-fiche";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";

const CATALOG_FORMAT_FROM_PROPOSAL: Record<string, string> = {
  "En entreprise": "Présentiel",
  "Au sein de Byound (Caen)": "Présentiel",
  Visio: "Distanciel synchrone",
  "E-learning": "E-learning",
};

export function catalogFormatsFromProposal(formats: string[]) {
  const next: string[] = [];
  for (const item of formats) {
    const mapped = CATALOG_FORMAT_FROM_PROPOSAL[item] ?? item.trim();
    if (mapped && !next.includes(mapped)) next.push(mapped);
  }
  return next;
}

export function expertFormationPublicPath(expertSlug: string, proposal: Pick<FormationProposal, "publicSlug" | "id">) {
  return `/experts/${expertSlug}/formations/${proposal.publicSlug || proposal.id}`;
}

export function proposalCatalogRow(params: {
  proposal: FormationProposal;
  expert: {
    id: string;
    name: string;
    firstName: string;
    lastName: string;
    headline: string;
    photoUrl: string | null;
  };
  slug: string;
}) {
  const course = proposalToTrainingCourse(params);
  return {
    slug: params.slug,
    title: course.title,
    short_description: course.short_description,
    long_description: course.long_description,
    domain: course.domain,
    cover_url: course.cover_url,
    duration: catalogDurationFromDays(params.proposal.durationDays || EXPERT_RECOMMENDED_DAYS),
    formats: catalogFormatsFromProposal(params.proposal.formats),
    objectives: course.objectives,
    skills: course.skills,
    prerequisites: course.prerequisites,
    audience: course.audience,
    intra_price: course.intra_price,
    inter_price: null,
    max_intra_participants: course.max_intra_participants,
    price_on_quote: false,
    financing_modalities: QUALIOPI_FINANCING_DEFAULT,
    contact_referent: QUALIOPI_PUBLIC_CONTACT_LINE,
    handicap_referent: QUALIOPI_HANDICAP_REFERENT_LINE,
    badge_name: null,
    badge_class_id: null,
    meta_description: course.meta_description,
    accroche_courte: course.short_description,
    instructors: course.instructors,
    program_structure: course.program_structure,
    level: course.level,
    methodology: course.methodology,
    recognition_type: course.recognition_type,
    recognition_detail: course.recognition_detail,
    pedagogical_modality: course.pedagogical_modality,
    pedagogical_modality_detail: course.pedagogical_modality_detail,
    trainer_id: course.trainer_id,
    trainer_name: course.trainer_name,
    trainer_headline: course.trainer_headline,
    trainer_photo_url: course.trainer_photo_url,
    is_active: true,
    source: "catalogue",
    catalog_surfaces: ["entreprise"],
    organization_id: null,
    updated_at: new Date().toISOString(),
  };
}

export function proposalToTrainingCourse(params: {
  proposal: FormationProposal;
  expert: {
    id: string;
    name: string;
    firstName: string;
    lastName: string;
    headline: string;
    photoUrl: string | null;
  };
}): TrainingCoursePublic {
  const { proposal, expert } = params;
  const days = proposal.durationDays || EXPERT_RECOMMENDED_DAYS;
  const intra = proposal.priceEur ?? priceFromDays(days);
  const presentation = stripMarkdownCopy(proposal.presentation);
  const tagline = proposal.tagline || firstSentence(presentation);
  const objectives = proposal.objectives
    .split("\n")
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
  const audience = proposal.audience
    .split("\n")
    .flatMap((line) => line.split(","))
    .map((item) => item.trim())
    .filter(Boolean);
  const slug = proposal.publicSlug || proposal.id;
  const pedagogy = proposal.pedagogy;
  const skillRows = skillRowsForPublic(pedagogy);
  return {
    id: proposal.id,
    slug,
    title: proposal.title,
    short_description: tagline || presentation.slice(0, 280) || null,
    long_description: presentation || null,
    domain: proposal.domain || null,
    cover_url: proposal.coverUrl,
    duration: proposal.durationLabel || durationLabelFromDays(days),
    level: outcomeLevelLabel(pedagogy.outcomeLevel) || null,
    formats: proposal.formats,
    objectives,
    skills: skillRows.length ? skillRows.map((row) => row.skill) : objectives,
    program: null,
    prerequisites: proposal.prerequisites || null,
    audience,
    intra_price: intra,
    inter_price: null,
    max_intra_participants: 12,
    price_on_quote: false,
    financing_modalities: QUALIOPI_FINANCING_DEFAULT,
    badge_name: null,
    meta_description: tagline || presentation.slice(0, 160) || null,
    seo_tags: null,
    faq: null,
    why_choose: null,
    instructors: [
      {
        expert_id: expert.id,
        role: "primary",
        sort_order: 0,
        first_name: expert.firstName,
        last_name: expert.lastName,
        headline: expert.headline || null,
        photo_url: expert.photoUrl,
      },
    ],
    badge_class_id: null,
    program_structure: proposal.program,
    page_blocks: null,
    sessions: null,
    benefits: null,
    case_studies: null,
    deliverables: null,
    methodology: [
      pedagogicalModalityLabel(pedagogy.pedagogicalModality),
      ...pedagogy.methods,
    ].filter((item): item is string => Boolean(item)),
    recognition_type: "attestation_fin",
    recognition_detail: `${PROPOSAL_ATTESTATION_LABEL} remise à chaque participant.`,
    pedagogical_modality: pedagogy.pedagogicalModality || null,
    pedagogical_modality_detail: pedagogy.pedagogicalModalityDetail || null,
    skill_rows: skillRows,
    illustrations: null,
    trainer_id: expert.id,
    trainer_name: expert.name,
    trainer_headline: expert.headline || null,
    trainer_photo_url: expert.photoUrl,
    is_active: proposal.status === "approved",
    created_at: proposal.createdAt || null,
    updated_at: proposal.reviewedAt || proposal.createdAt || null,
    rating: 0,
    companies_count: 0,
    price_label: formatQualiopiTariff({
      price_on_quote: false,
      intra_price: intra,
      max_intra_participants: 12,
    }),
  };
}
