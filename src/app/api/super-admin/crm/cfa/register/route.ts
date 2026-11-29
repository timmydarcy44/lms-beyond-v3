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

  const contentType = request.headers.get("content-type") ?? "";
  let personId = "";
  let rawType = "";
  let detail = "";
  let occurredAt: string | null = null;
  let file: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    personId = String(form.get("personId") ?? "").trim();
    rawType = String(form.get("type") ?? "").trim();
    detail = String(form.get("detail") ?? "").trim();
    occurredAt = String(form.get("occurredAt") ?? "").trim() || null;
    const uploaded = form.get("file");
    file = uploaded instanceof File && uploaded.size > 0 ? uploaded : null;
  } else {
    const body = (await request.json().catch(() => null)) as {
      personId?: string;
      type?: string;
      detail?: string;
      occurredAt?: string;
    } | null;
    personId = String(body?.personId ?? "").trim();
    rawType = String(body?.type ?? "").trim();
    detail = String(body?.detail ?? "").trim();
    occurredAt = String(body?.occurredAt ?? "").trim() || null;
  }

  if (!personId) return NextResponse.json({ error: "Dossier manquant." }, { status: 400 });
  if (!FOLLOW_UP_TYPES.has(rawType)) {
    return NextResponse.json({ error: "Type d’échange invalide." }, { status: 400 });
  }
  if (!detail && !file) return NextResponse.json({ error: "Précisez le contenu de l’échange ou joignez un PDF." }, { status: 400 });

  const isVisio = rawType === "visio";
  const type = (isVisio ? "meeting" : rawType) as CfaRegisterType;
  if (!CFA_REGISTER_TYPES.includes(type)) {
    return NextResponse.json({ error: "Type d’échange invalide." }, { status: 400 });
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  let proofUrl: string | null = null;
  const payload: Record<string, unknown> = { channel: isVisio ? "visio" : rawType, source: "learner_follow_up" };
  if (file) {
    const lower = file.name.toLowerCase();
    const mime = file.type || (lower.endsWith(".pdf") ? "application/pdf" : "");
    if (file.size > 10 * 1024 * 1024 || mime !== "application/pdf") {
      return NextResponse.json({ error: "PDF uniquement, 10 Mo maximum." }, { status: 400 });
    }
    const path = `${personId}/register/${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await db.storage
      .from("cfa-applications")
      .upload(path, await file.arrayBuffer(), { contentType: "application/pdf", upsert: false });
    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 400 });
    proofUrl = path;
    payload.path = path;
    payload.bucket = "cfa-applications";
    payload.originalName = file.name.slice(0, 240);
  }

  await appendCfaRegister(db, {
    personId,
    type,
    detail: detail || (file ? `PDF joint : ${file.name}` : null),
    actorId: session.id,
    occurredAt,
    proofUrl,
    payload,
  });
  const entries = await loadCfaRegister(db, personId);
  return NextResponse.json({ ok: true, entries });
}
