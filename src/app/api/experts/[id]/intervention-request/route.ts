import { NextRequest, NextResponse } from "next/server";
import { looksLikeEmail } from "@/lib/expert/public-expert-gate";
import { loadPublicExpertRecord } from "@/lib/expert/public-expert-page";
import { createInterventionRequest, interventionRequestRateLimited } from "@/lib/expert/intervention-request";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (interventionRequestRateLimited(`${ip}:${id}`)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard." }, { status: 429 });
  }
  const body = await request.json().catch(() => ({}));
  if (String(body.website ?? "").trim()) {
    return NextResponse.json({ ok: true });
  }
  const company = String(body.company ?? "").trim();
  const contactName = String(body.contactName ?? "").trim();
  const contactEmail = String(body.contactEmail ?? "").trim();
  const need = String(body.need ?? "").trim();
  if (!company || !contactName || !looksLikeEmail(contactEmail) || need.length < 20) {
    return NextResponse.json({ error: "Merci de renseigner l’entreprise, le contact, un e-mail valide et votre besoin." }, { status: 400 });
  }
  const loaded = await loadPublicExpertRecord(id);
  if (!loaded?.profile.published) {
    return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });
  }
  const result = await createInterventionRequest({
    expertId: loaded.profile.id,
    expertName: loaded.profile.name,
    company: company.slice(0, 160),
    contactName: contactName.slice(0, 120),
    contactEmail,
    contactPhone: String(body.contactPhone ?? "").trim().slice(0, 40),
    need: need.slice(0, 4000),
    headcount: String(body.headcount ?? "").trim().slice(0, 40),
    periodLabel: String(body.periodLabel ?? "").trim().slice(0, 80),
    formationTitle: String(body.formationTitle ?? "").trim().slice(0, 160),
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
