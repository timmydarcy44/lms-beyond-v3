import { NextResponse } from "next/server";
import { generateText } from "@/lib/ai/openai-client";
import { formatWhenRange } from "@/lib/control/agenda/dates";
import { buildAgendaReportPrompt, hasAgendaReportSource } from "@/lib/control/agenda/polish-report";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAgendaAdmin();
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  if (id.startsWith("ext-")) return NextResponse.json({ error: "Lecture seule" }, { status: 403 });

  const body = (await request.json().catch(() => ({}))) as { notes?: string; report?: string };
  const notes = text(body.notes);
  const draft = text(body.report);
  if (!hasAgendaReportSource(notes, draft)) {
    return NextResponse.json({ error: "Notez d’abord quelques points, même en vrac." }, { status: 400 });
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const event = await db
    .from("agenda_events")
    .select("id, title, type, starts_at, ends_at, all_day, contact_name, created_by, organization_id")
    .eq("id", id)
    .maybeSingle();
  if (event.error || !event.data) return NextResponse.json({ error: "Rendez-vous introuvable" }, { status: 404 });
  if (event.data.type === "care_prive" && event.data.created_by !== auth.user.id) {
    return NextResponse.json({ error: "Créneau privé" }, { status: 403 });
  }

  let organizationName = "";
  if (event.data.organization_id) {
    const org = await db.from("organizations").select("name").eq("id", event.data.organization_id).maybeSingle();
    organizationName = text(org.data?.name);
  }

  const prompt = buildAgendaReportPrompt({
    title: text(event.data.title),
    whenLabel: formatWhenRange(String(event.data.starts_at), String(event.data.ends_at), event.data.all_day === true),
    contactName: text(event.data.contact_name),
    organizationName,
    notes,
    draft,
  });
  const report = await generateText(prompt, { maxTokens: 900 });
  if (!report?.trim()) return NextResponse.json({ error: "Génération impossible pour le moment." }, { status: 502 });
  return NextResponse.json({ report: report.trim() });
}
