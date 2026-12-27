import type { SupabaseClient } from "@supabase/supabase-js";
import { missingRelation } from "@/lib/expert/care-auth";

export const EXPERT_SLOT_SELECT_FULL =
  "id,starts_at,ends_at,format,location,mission_id,recurrence_rule,parent_slot_id,booking_id,session_duration_min,buffer_min";
const EXPERT_SLOT_SELECT_MID = "id,starts_at,ends_at,format,location,mission_id,recurrence_rule";
const EXPERT_SLOT_SELECT_MIN = "id,starts_at,ends_at,format,location,mission_id";
const PAGE = 1000;

export async function fetchAllExpertSlotRows(
  db: SupabaseClient,
  expertIds: string[],
  select = EXPERT_SLOT_SELECT_FULL,
  range?: { fromIso: string; toIso: string },
) {
  const ids = [...new Set(expertIds.filter(Boolean))];
  if (!ids.length) return [] as Array<Record<string, unknown>>;
  let currentSelect = select;
  const rows: Array<Record<string, unknown>> = [];
  const pageQuery = (columns: string, from: number, to: number) => {
    let queryBuilder = db.from("expert_slots").select(columns).in("expert_id", ids).order("id");
    if (range) queryBuilder = queryBuilder.lt("starts_at", range.toIso).gt("ends_at", range.fromIso);
    return queryBuilder.range(from, to);
  };
  for (let from = 0; from < 50_000; from += PAGE) {
    const to = from + PAGE - 1;
    let query = await pageQuery(currentSelect, from, to);
    if (query.error && /parent_slot_id|session_duration_min|booking_id|column|schema cache/i.test(query.error.message ?? "")) {
      currentSelect = EXPERT_SLOT_SELECT_MID;
      query = await pageQuery(currentSelect, from, to);
    }
    if (query.error && /recurrence_rule|column/i.test(query.error.message ?? "")) {
      currentSelect = EXPERT_SLOT_SELECT_MIN;
      query = await pageQuery(currentSelect, from, to);
    }
    if (missingRelation(query.error) || query.error) {
      if (from === 0) return [];
      break;
    }
    const batch = (query.data ?? []) as Array<Record<string, unknown>>;
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }
  return rows;
}
