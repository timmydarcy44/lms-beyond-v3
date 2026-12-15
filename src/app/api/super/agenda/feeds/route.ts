import { NextResponse } from "next/server";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { assertPublicHttpsIcsUrl, encryptIcsUrl } from "@/lib/control/agenda/ics-crypto";
import { syncAgendaFeeds } from "@/lib/control/agenda/sync-feeds";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { CONTENTIN_EMAIL } from "@/lib/utils/contentin-theme";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

function isJessicaStaff(email: string | null | undefined) {
  const value = (email ?? "").trim().toLowerCase();
  return value === CONTENTIN_EMAIL || value === "jessica.contentin@byound.fr" || value.includes("jessica");
}

export async function GET(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const feeds = await db
    .from("agenda_external_feeds")
    .select("id, label, import_mode, enabled, last_synced_at, last_error, ics_host, created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });
  if (feeds.error) return NextResponse.json({ feeds: [] });
  return NextResponse.json({
    feeds: (feeds.data ?? []).map((row) => ({
      id: row.id,
      label: row.label,
      importMode: row.import_mode,
      enabled: row.enabled,
      lastSyncedAt: row.last_synced_at,
      lastError: row.last_error,
      host: row.ics_host,
      urlMasked: "••••",
    })),
    defaultBusyOnly: isJessicaStaff(auth.user.email),
  });
}

export async function POST(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const checked = assertPublicHttpsIcsUrl(String(body.url ?? ""));
  if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 });
  const label = String(body.label ?? "").trim() || "Agenda externe";
  let mode = String(body.importMode ?? body.import_mode ?? (isJessicaStaff(auth.user.email) ? "busy_only" : "full"));
  if (mode !== "full") mode = "busy_only";
  if (isJessicaStaff(auth.user.email) && mode !== "full") mode = "busy_only";
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  let encrypted: string;
  try {
    encrypted = encryptIcsUrl(checked.url);
  } catch {
    return NextResponse.json({ error: "Chiffrement indisponible (AGENDA_ICS_ENCRYPTION_KEY)" }, { status: 500 });
  }
  const inserted = await db
    .from("agenda_external_feeds")
    .insert({
      user_id: auth.user.id,
      label,
      ics_url_encrypted: encrypted,
      ics_host: checked.host,
      import_mode: mode,
      enabled: true,
    })
    .select("id")
    .single();
  if (inserted.error) return NextResponse.json({ error: inserted.error.message }, { status: 500 });
  const sync = await syncAgendaFeeds({ userId: auth.user.id, feedId: inserted.data.id });
  return NextResponse.json({ id: inserted.data.id, sync }, { status: 201 });
}
