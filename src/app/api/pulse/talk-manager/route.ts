import { NextResponse } from "next/server";
import { looksLikeTestAccount } from "@/lib/control/test-account";
import { sendEmail } from "@/lib/email/resend-client";
import { requireSalariePulseContext } from "@/lib/pulse/access";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await requireSalariePulseContext();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  if (ctx.preview) return NextResponse.json({ error: "PREVIEW_READONLY" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { message?: string } | null;
  const message = String(body?.message ?? "").trim().slice(0, 2000);
  if (!message) return NextResponse.json({ error: "MESSAGE" }, { status: 400 });

  const { data: managers } = await ctx.db
    .from("profiles")
    .select("email, role")
    .eq("company_id", ctx.orgId)
    .limit(20);
  const targets = (managers ?? [])
    .map((row) => row as { email?: string | null; role?: string | null })
    .filter((row) => {
      const role = String(row.role ?? "").toLowerCase();
      return (role === "entreprise" || role === "admin_hr" || role === "rh") && looksLikeTestAccount({ email: row.email });
    });
  if (!targets.length) return NextResponse.json({ error: "NO_TEST_MANAGER" }, { status: 400 });

  const fromName = ctx.firstName || "Un collaborateur";
  for (const manager of targets) {
    if (!manager.email) continue;
    await sendEmail({
      to: manager.email,
      subject: `${fromName} demande un échange (Pulse)`,
      html: `<p>${fromName} a choisi d’envoyer ce message depuis Pulse. Ce n’est pas anonyme.</p><p>${message.replace(/</g, "")}</p>`,
      skipBcc: true,
    });
  }
  return NextResponse.json({ ok: true });
}
