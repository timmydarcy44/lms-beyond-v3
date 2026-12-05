import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { resolveEffectiveApprenantUserId } from "@/lib/control/learner-preview";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { slug?: string; saved?: boolean } | null;
  const slug = String(body?.slug ?? "").trim();
  if (!slug) return NextResponse.json({ error: "SLUG_REQUIRED" }, { status: 400 });

  const db = getServiceRoleClient() ?? (await getServerClient());
  if (!db) return NextResponse.json({ error: "NO_DB_CLIENT" }, { status: 500 });

  const { userId } = await resolveEffectiveApprenantUserId(session.id);
  const saved = body?.saved !== false;

  if (saved) {
    const { error } = await db
      .from("learner_saved_public_offers")
      .upsert({ user_id: userId, offer_slug: slug }, { onConflict: "user_id,offer_slug" });
    if (error) return NextResponse.json({ error: "SAVE_FAILED" }, { status: 500 });
  } else {
    const { error } = await db
      .from("learner_saved_public_offers")
      .delete()
      .eq("user_id", userId)
      .eq("offer_slug", slug);
    if (error) return NextResponse.json({ error: "SAVE_FAILED" }, { status: 500 });
  }

  return NextResponse.json({ slug, saved });
}
