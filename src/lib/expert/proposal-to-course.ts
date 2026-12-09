import type { FormationProposal } from "@/lib/expert/formation-proposals";
import { firstSentence, stripMarkdownCopy } from "@/lib/expert/plain-copy";
import { durationLabelFromDays, priceFromDays } from "@/lib/expert/proposal-program";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";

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
    duration: course.duration,
    formats: course.formats,
    objectives: course.objectives,
    skills: course.skills,
    prerequisites: course.prerequisites,
    audience: course.audience,
    intra_price: course.intra_price,
    max_intra_participants: 12,
    meta_description: course.meta_description,
    instructors: course.instructors,
    program_structure: course.program_structure,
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
  const days = proposal.durationDays || (proposal.priceEur && proposal.priceEur % 2000 === 0 ? proposal.priceEur / 2000 : 2);
  const intra = proposal.indicativePriceHt ?? proposal.priceEur ?? priceFromDays(days);
  const presentation = stripMarkdownCopy(proposal.presentation);
  const experience = stripMarkdownCopy(proposal.themeExperience ?? "");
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
  return {
    id: proposal.id,
    slug,
    title: proposal.title,
    short_description: tagline || presentation.slice(0, 280) || null,
    long_description: [presentation, experience ? `Expérience du formateur\n${experience}` : ""].filter(Boolean).join("\n\n") || null,
    domain: proposal.domain || null,
    cover_url: proposal.coverUrl,
    duration: proposal.durationLabel || durationLabelFromDays(days),
    level: null,
    formats: proposal.formats,
    objectives,
    skills: objectives,
    program: null,
    prerequisites: proposal.prerequisites || null,
    audience,
    intra_price: intra,
    inter_price: null,
    max_intra_participants: 12,
    badge_name: null,
    meta_description: tagline || presentation.slice(0, 160) || null,
    seo_tags: null,
    faq: null,
    why_choose: experience ? [experience] : null,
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
    methodology: experience ? [experience] : null,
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
    price_label: `${intra.toLocaleString("fr-FR")} € HT / groupe`,
  };
}
