import { NextResponse } from "next/server";
import { searchAgendaContacts } from "@/lib/control/agenda/contact-search";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAgendaAdmin();
  if (auth.error || !auth.user) return auth.error;
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const items = await searchAgendaContacts(q);
  return NextResponse.json({ items });
}
