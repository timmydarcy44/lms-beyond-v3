import type { SupabaseClient } from "@supabase/supabase-js";
import {
  collectProposalHaystack,
  findForeignClientMentions,
} from "@/lib/training-courses/proposal-foreign-clients";

export async function foreignClientsInProposal(
  service: SupabaseClient,
  orgId: string,
  payload: Record<string, unknown>,
): Promise<string[]> {
  const { data } = await service.from("organizations").select("id, name").not("name", "is", null);
  return findForeignClientMentions(collectProposalHaystack(payload), orgId, data ?? []);
}
