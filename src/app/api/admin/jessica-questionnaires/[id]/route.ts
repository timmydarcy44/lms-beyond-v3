import { NextRequest, NextResponse } from "next/server";
import { updateJessicaQuestionnaire } from "@/lib/queries/jessica-questionnaires";
import type { JessicaQuestionDef } from "@/lib/jessica-contentin/questionnaires";
import { requireJessicaStudio } from "@/lib/auth/require-jessica-studio";


type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, ctx: Ctx) {
  const _sa = await requireJessicaStudio();
  if (!_sa.ok) return _sa.response;
  const user = _sa.user;

  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as {
    title?: string;
    description?: string;
    questions?: JessicaQuestionDef[];
    is_active?: boolean;
  } | null;

  if (!body) return NextResponse.json({ error: "Corps invalide" }, { status: 400 });

  const result = await updateJessicaQuestionnaire(id, body);
  if (result.error || !result.row) {
    return NextResponse.json({ error: result.error ?? "Mise à jour impossible" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, questionnaire: result.row });
}
