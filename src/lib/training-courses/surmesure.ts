import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import type { TrainingCourseRow } from "@/lib/training-courses/types";

export const SURMESURE_SELECT_CORE =
  "id,slug,title,short_description,long_description,domain,cover_url,duration,level,formats,objectives,skills,program,program_structure,prerequisites,audience,intra_price,inter_price,max_intra_participants,badge_name,specific_needs,organization_id,source,is_active,created_at,updated_at,trainer_name,trainer_headline,trainer_photo_url,financing_modalities,handicap_referent";

export const SURMESURE_SELECT = `${SURMESURE_SELECT_CORE},proposed_at,proposed_by,proposal_status,proposal_change_request,proposal_change_requested_at,proposal_change_requested_by,proposal_valid_until,proposal_accepted_at,proposal_eval_before,proposal_eval_during,proposal_eval_after,proposal_program_hash`;

export type SurMesureProposalStatus =
  | "draft"
  | "proposed"
  | "change_requested"
  | "accepted"
  | "refused"
  | "expired";

export type SurMesureCourse = Pick<
  TrainingCourseRow,
  | "id"
  | "slug"
  | "title"
  | "short_description"
  | "long_description"
  | "domain"
  | "duration"
  | "level"
  | "formats"
  | "objectives"
  | "skills"
  | "prerequisites"
  | "audience"
  | "intra_price"
  | "inter_price"
  | "max_intra_participants"
  | "badge_name"
  | "is_active"
  | "created_at"
  | "updated_at"
> & {
  organization_id: string;
  source: "surmesure";
  specific_needs: string | null;
  program_structure: TrainingProgramSection[] | null;
  proposed_at: string | null;
  proposed_by?: string | null;
  proposal_status: SurMesureProposalStatus | null;
  proposal_change_request: string | null;
  proposal_change_requested_at: string | null;
  proposal_change_requested_by?: string | null;
  proposal_valid_until?: string | null;
  proposal_accepted_at?: string | null;
  proposal_eval_before?: string | null;
  proposal_eval_during?: string | null;
  proposal_eval_after?: string | null;
  trainer_name?: string | null;
  trainer_headline?: string | null;
  trainer_photo_url?: string | null;
  financing_modalities?: string | null;
  handicap_referent?: string | null;
};

export function slugifySurMesure(title: string, orgId: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const org = orgId.replace(/-/g, "").slice(0, 8);
  return `sm-${org}-${base || "formation"}-${Date.now().toString(36)}`;
}

export function splitLines(value: string): string[] {
  return value
    .split(/\n|;/)
    .map((s) => s.trim())
    .filter(Boolean);
}
