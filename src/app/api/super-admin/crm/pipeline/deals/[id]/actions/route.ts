import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { resolveFollowupEntry } from "@/lib/crm/followup-entry";
import { synthesizeCallFromNotes } from "@/lib/crm/pipeline-ai-synthesis";
import { getServiceRoleClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const supabase = getServiceRoleClient();
  if (!supabase) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("crm_pipeline_deal_actions")
    .select("*")
    .eq("deal_id", id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ actions: data ?? [] });
}

export async function POST(req: NextRequest, ctx: Ctx) {
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const { id: dealId } = await ctx.params;
  const supabase = getServiceRoleClient();
  if (!supabase) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const action_type = String(body?.action_type ?? "note").trim();
  const notes = body?.notes ? String(body.notes).trim() : null;
  const title = body?.title ? String(body.title).trim() : null;
  const created_by_email = body?.created_by_email ? String(body.created_by_email).trim() : null;
  const withAi = body?.with_ai_summary === true;
  const followup = resolveFollowupEntry({
    entryKind: body?.entry_kind ? String(body.entry_kind) : null,
    actionType: action_type,
    dueDate: body?.due_date ? String(body.due_date) : null,
    schedule: body?.schedule === true,
  });
  if (!followup.ok) return NextResponse.json({ error: followup.error }, { status: 400 });

  const { data: deal } = await supabase
    .from("crm_pipeline_deals")
    .select("company_name, contact_first_name")
    .eq("id", dealId)
    .maybeSingle();

  if (!deal) {
    return NextResponse.json({ error: "Deal introuvable" }, { status: 404 });
  }

  let ai_summary: string | null = null;
  if (withAi && notes) {
    ai_summary = await synthesizeCallFromNotes({
      companyName: String(deal.company_name),
      contactName: String(deal.contact_first_name ?? ""),
      actionType: action_type,
      notes,
    });
  }

  const insertRow: Record<string, unknown> = {
    deal_id: dealId,
    action_type: followup.entryKind === "note" ? "note" : action_type,
    title,
    notes,
    ai_summary,
    created_by_email,
    entry_kind: followup.entryKind,
    due_date: followup.dueDate,
  };

  let { data, error } = await supabase.from("crm_pipeline_deal_actions").insert(insertRow).select("*").single();
  if (error && /entry_kind|due_date/i.test(error.message)) {
    delete insertRow.entry_kind;
    delete insertRow.due_date;
    ({ data, error } = await supabase.from("crm_pipeline_deal_actions").insert(insertRow).select("*").single());
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const dealPatch: Record<string, unknown> = {
    last_contact_date: new Date().toISOString().slice(0, 10),
    updated_at: new Date().toISOString(),
  };
  if (followup.entryKind === "action" && followup.dueDate) {
    dealPatch.next_action = title || notes || "Action";
    dealPatch.next_action_date = followup.dueDate;
  }

  await supabase.from("crm_pipeline_deals").update(dealPatch).eq("id", dealId);

  return NextResponse.json({ action: data });
}
