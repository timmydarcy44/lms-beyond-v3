import { NextRequest, NextResponse } from "next/server";
import { requireCareExpert } from "@/lib/expert/care-auth";
import { loadClientFiche } from "@/lib/care/load-client-fiche";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const id = (await params).id?.trim();
  if (!id) return NextResponse.json({ error: "Membre requis" }, { status: 400 });
  const loaded = await loadClientFiche(gate.db, gate.expertId, id);
  if (loaded.status !== 200 || !loaded.payload) {
    return NextResponse.json({ error: loaded.error }, { status: loaded.status });
  }
  const { client, responses, invites, invoices, sessions } = loaded.payload;
  const body = {
    exportedAt: new Date().toISOString(),
    client: {
      first_name: client.first_name,
      last_name: client.last_name,
      email: client.email,
      phone: client.phone,
      address_line: client.address_line,
      postal_code: client.postal_code,
      city: client.city,
      follow_up: client.follow_up,
      notes: client.notes,
      created_at: client.created_at,
    },
    tests: (responses as Array<{ test_slug: string; submitted_at: string; score_label: string | null }>).map((row) => ({
      test: row.test_slug,
      submitted_at: row.submitted_at,
      score_label: row.score_label,
    })),
    invites: invites,
    invoices: invoices,
    sessions: sessions.map((item) => ({
      startsAt: item.startsAt,
      endsAt: item.endsAt,
      format: item.format,
      prestation: item.prestation,
      status: item.status,
    })),
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="client-${client.last_name || client.id}.json"`,
    },
  });
}
