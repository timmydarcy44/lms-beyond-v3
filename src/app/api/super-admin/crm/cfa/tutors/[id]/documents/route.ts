import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { loadTutorFile } from "@/lib/cfa/load-tutor-file";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "Session requise" }, { status: 401 });
  const { id } = await params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Fichier manquant." }, { status: 400 });
  }
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "10 Mo maximum." }, { status: 400 });
  const current = await loadTutorFile(db, id);
  if (!current?.tutor.userId) return NextResponse.json({ error: "Le tuteur n’a pas encore de compte." }, { status: 400 });
  const kind = String(form.get("kind") ?? "other");
  const title = String(form.get("title") ?? file.name).trim() || file.name;
  const statusLabel = String(form.get("statusLabel") ?? "").trim() || null;
  const path = `${current.tutor.userId}/tutor-docs/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
  const uploaded = await db.storage.from("cfa-applications").upload(path, await file.arrayBuffer(), {
    contentType: file.type || "application/pdf",
    upsert: false,
  });
  if (uploaded.error) return NextResponse.json({ error: uploaded.error.message }, { status: 400 });
  const inserted = await db.from("tutor_shared_documents").insert({
    tutor_user_id: current.tutor.userId,
    company_tutor_id: id,
    kind: ["cerfa", "convention", "guide", "attestation", "other"].includes(kind) ? kind : "other",
    title,
    status_label: statusLabel,
    storage_path: path,
    storage_bucket: "cfa-applications",
    created_by: session.id,
  });
  if (inserted.error) return NextResponse.json({ error: inserted.error.message }, { status: 400 });
  return NextResponse.json(await loadTutorFile(db, id));
}
