import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { appendCfaRegister, CFA_REGISTER_TYPES, loadCfaRegister, type CfaRegisterType } from "@/lib/cfa/person-register";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const FOLLOW_UP_TYPES = new Set(["call", "meeting", "email_sent", "note", "follow_up", "visio"]);

export async function GET(request: NextRequest) {
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!id) return NextResponse.json({ error: "Dossier manquant." }, { status: 400 });
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const entries = await loadCfaRegister(db, id);
  return NextResponse.json({ entries });
}

export async function POST(request: NextRequest) {
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "Session requise." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    personId?: string;
    type?: string;
    detail?: string;
    occurredAt?: string;
  } | null;
  const personId = String(body?.personId ?? "").trim();
  const rawType = String(body?.type ?? "").trim();
  const detail = String(body?.detail ?? "").trim();
  const occurredAt = String(body?.occurredAt ?? "").trim() || null;
  if (!personId) return NextResponse.json({ error: "Dossier manquant." }, { status: 400 });
  if (!FOLLOW_UP_TYPES.has(rawType)) {
    return NextResponse.json({ error: "Type d’échange invalide." }, { status: 400 });
  }
  if (!detail) return NextResponse.json({ error: "Précisez le contenu de l’échange." }, { status: 400 });

  const isVisio = rawType === "visio";
  const type = (isVisio ? "meeting" : rawType) as CfaRegisterType;
  if (!CFA_REGISTER_TYPES.includes(type)) {
    return NextResponse.json({ error: "Type d’échange invalide." }, { status: 400 });
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  await appendCfaRegister(db, {
    personId,
    type,
    detail,
    actorId: session.id,
    occurredAt,
    payload: { channel: isVisio ? "visio" : rawType, source: "learner_follow_up" },
  });
  const entries = await loadCfaRegister(db, personId);
  return NextResponse.json({ ok: true, entries });
}
