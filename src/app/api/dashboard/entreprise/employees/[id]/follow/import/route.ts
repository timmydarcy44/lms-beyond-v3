import { NextRequest, NextResponse } from "next/server";
import { generateJSON, generateText } from "@/lib/ai/openai-client";
import { addYearsIso, computeCareerInterviewDeadlines } from "@/lib/entreprise/career-interview-deadlines";
import {
  extractInterviewFileText,
  INTERVIEW_FILE_MAX_BYTES,
} from "@/lib/entreprise/extract-interview-file";
import {
  isVirtualFollowEmployeeId,
  rememberDemoFollowImport,
  type DemoFollowItem,
} from "@/lib/entreprise/follow-demo-store";
import {
  INTERVIEW_ACTION_PLAN_PROMPT,
  INTERVIEW_EXTRACT_PROMPT,
  INTERVIEW_GRID_PROMPT,
  actionPlanLooksThin,
  composeGridSynthesis,
  enrichGridFromSource,
  gridLine,
  gridScoresMissing,
  mergeActionPlan,
  mergeGridIntoExtract,
  normalizeInterviewExtract,
  stripSynthesisMarkup,
  synthesisClaimsEmptyGrid,
  synthesisMissesGrid,
} from "@/lib/entreprise/interview-cr-extract";
import { sanitizeInterviewTextForAi } from "@/lib/entreprise/follow-progress";
import { loadEmployeeTestResults } from "@/lib/entreprise/employee-profile-diagnostics";
import { buildLeanFollowContext, leanContextPromptBlock } from "@/lib/entreprise/follow-lean-context";
import {
  JADE_DISC_SCORES,
  JADE_IDMC_AXES,
  JADE_SOFT_SKILLS_RADAR,
} from "@/lib/demo/jade-dashboard-mocks";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DOC_TYPES = [
  "entretien_annuel",
  "entretien_parcours",
  "point_etape",
  "entretien_professionnel",
  "entretien_importe",
] as const;

async function loadEmployee(service: NonNullable<ReturnType<typeof getServiceRoleClient>>, employeeId: string, organizationId: string) {
  const { data: employee } = await service
    .from("employees")
    .select("id, first_name, last_name, email, hire_date, company_id, profile_id")
    .eq("id", employeeId)
    .eq("company_id", organizationId)
    .maybeSingle();
  return employee;
}

async function parseRequest(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const fileValue = form.get("file");
    const extractedRaw = form.get("extracted");
    const createRaw = form.get("create_items");
    return {
      action: String(form.get("action") ?? "extract"),
      text: String(form.get("text") ?? ""),
      extracted: extractedRaw ? JSON.parse(String(extractedRaw)) : null,
      create_items: createRaw ? JSON.parse(String(createRaw)) : [],
      file: fileValue instanceof File ? fileValue : null,
    };
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  return {
    action: String(body?.action ?? "extract"),
    text: String(body?.text ?? ""),
    extracted: body?.extracted ?? null,
    create_items: body?.create_items ?? [],
    file: null as File | null,
  };
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const payload = await parseRequest(request).catch(() => null);
  if (!payload) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  const virtual = isVirtualFollowEmployeeId(employeeId);
  const employee = virtual
    ? { id: employeeId, hire_date: null as string | null, profile_id: null as string | null }
    : await loadEmployee(service, employeeId, access.organizationId);
  if (!employee) return NextResponse.json({ error: "Collaborateur introuvable" }, { status: 404 });

  if (payload.action === "extract") {
    let raw = payload.text.trim();
    if (payload.file) {
      if (payload.file.size > INTERVIEW_FILE_MAX_BYTES) {
        return NextResponse.json({ error: "Fichier trop lourd (8 Mo max)." }, { status: 400 });
      }
      const buffer = Buffer.from(await payload.file.arrayBuffer());
      const extractedFile = await extractInterviewFileText({
        name: payload.file.name,
        type: payload.file.type,
        buffer,
      });
      if (extractedFile.error || extractedFile.text.trim().length < 20) {
        return NextResponse.json({ error: extractedFile.error ?? "Aucun texte lisible dans le fichier." }, { status: 400 });
      }
      raw = extractedFile.text.trim();
    }
    if (raw.length < 20) return NextResponse.json({ error: "Collez un compte rendu ou déposez un fichier." }, { status: 400 });
    const sanitized = sanitizeInterviewTextForAi(raw);
    const tests = virtual
      ? {
          disc: JADE_DISC_SCORES,
          idmc_score: 73,
          idmc_axes: JADE_IDMC_AXES,
          soft_skills: JADE_SOFT_SKILLS_RADAR,
          updated_at: null,
        }
      : employee.profile_id
        ? await loadEmployeeTestResults(service, employee.profile_id)
        : null;
    const lean = buildLeanFollowContext(tests, { title: "plan d'action issu de l'entretien" });
    const extracted = await generateJSON(
      `Compte rendu (anonymisé) :\n${sanitized}\n\n${leanContextPromptBlock(lean)}\n\nPlan d'action EXHAUSTIF : recopiez tous les engagements du CR, une mission par critère faible de la grille (citez la note), formations liées, objectifs mesurables. Pas un résumé. N'inventez aucune note.`,
      undefined,
      INTERVIEW_EXTRACT_PROMPT,
    );
    if (!extracted) return NextResponse.json({ error: "Analyse indisponible pour le moment." }, { status: 503 });
    let parsed = enrichGridFromSource(normalizeInterviewExtract(extracted), sanitized);
    if (gridScoresMissing(parsed)) {
      const extraGrid = await generateJSON(
        `Grille extraite du compte rendu (ignorez la colonne Cible / Attendu). Remplissez score = colonne d'évaluation cochée.\n${sanitized.slice(0, 12_000)}`,
        undefined,
        INTERVIEW_GRID_PROMPT,
      );
      if (extraGrid) parsed = enrichGridFromSource(mergeGridIntoExtract(parsed, extraGrid), sanitized);
    }
    parsed.synthesis = stripSynthesisMarkup(parsed.synthesis);
    const synthesisBroken =
      !parsed.synthesis ||
      synthesisMissesGrid(parsed) ||
      synthesisClaimsEmptyGrid(parsed.synthesis) ||
      /\bcibles?\b/i.test(parsed.synthesis);
    if (synthesisBroken) {
      const gridLines = parsed.evaluation_grid.map((row) => gridLine(row)).join("\n");
      const fallback = await generateText(
        `Rédigez la synthèse d'un entretien RH (vouvoiement) EN PARTANT DE LA GRILLE. Texte brut : aucun markdown (** ## listes). Ne dites jamais que la grille est vide ou non remplie. N'utilisez jamais le mot cible. Trois paragraphes : 1) faits — citez CHAQUE critère et son niveau réel (Maîtrisé, Acquis, En cours, Non acquis, ou la note) ; 2) accords / souhaits ; 3) prochaines étapes liées aux écarts. N'inventez aucune note.\nGrille :\n${gridLines || "aucune"}\nExtrait :\n${sanitized.slice(0, 8000)}`,
        { maxTokens: 900 },
      );
      parsed.synthesis =
        stripSynthesisMarkup(fallback) || composeGridSynthesis(parsed) || parsed.grid_insights.summary;
    }
    if (actionPlanLooksThin(parsed)) {
      const gridLines = parsed.evaluation_grid
        .map((row) => `${row.criterion}${row.score ? ` : ${row.score}` : ""} [${row.level ?? ""}]`)
        .join("\n");
      const extraPlan = await generateJSON(
        `Grille :\n${gridLines || "aucune"}\nÉcarts : ${parsed.grid_insights.gaps.join(" ; ") || "—"}\nSynthèse :\n${parsed.synthesis || ""}\nCompte rendu :\n${sanitized.slice(0, 10_000)}`,
        undefined,
        INTERVIEW_ACTION_PLAN_PROMPT,
      );
      if (extraPlan) parsed = mergeActionPlan(parsed, extraPlan);
    }
    let periodYears = 4;
    if (!virtual) {
      const { data: org } = await service
        .from("organizations")
        .select("professional_interview_period_years")
        .eq("id", access.organizationId)
        .maybeSingle();
      periodYears = Number(org?.professional_interview_period_years ?? 4);
    }
    const nextLegal = computeCareerInterviewDeadlines({
      hireDate: employee.hire_date ? String(employee.hire_date).slice(0, 10) : null,
      lastProfessionalDate: parsed.date,
      periodYears,
    });
    return NextResponse.json({ extracted: parsed, nextLegal, text: raw.slice(0, 40_000) });
  }

  if (payload.action !== "commit") return NextResponse.json({ error: "Action inconnue" }, { status: 400 });

  const extracted = normalizeInterviewExtract(payload.extracted);
  const createItems = Array.isArray(payload.create_items) ? payload.create_items.map(String) : [];
  const docType = extracted.type || "entretien_importe";
  const date = extracted.date || new Date().toISOString().slice(0, 10);
  const title = `Entretien importé — ${new Date(date).toLocaleDateString("fr-FR")}`;

  let fileUrl: string | null = null;
  let fileName: string | null = null;
  let storagePath: string | null = null;
  if (!virtual && payload.file && payload.file.size > 0) {
    if (payload.file.size > INTERVIEW_FILE_MAX_BYTES) {
      return NextResponse.json({ error: "Fichier trop lourd (8 Mo max)." }, { status: 400 });
    }
    const safe = payload.file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "cr.pdf";
    storagePath = `${access.organizationId}/${employeeId}/interviews/${crypto.randomUUID()}-${safe}`;
    const buffer = Buffer.from(await payload.file.arrayBuffer());
    const { error: uploadErr } = await service.storage.from("hr-private").upload(storagePath, buffer, {
      contentType: payload.file.type || "application/octet-stream",
      upsert: false,
    });
    if (uploadErr) return NextResponse.json({ error: `Fichier non enregistré : ${uploadErr.message}` }, { status: 400 });
    fileUrl = storagePath;
    fileName = payload.file.name;
  } else if (virtual && payload.file) {
    fileName = payload.file.name;
  }

  if (virtual) {
    const documentId = crypto.randomUUID();
    const now = new Date().toISOString();
    const document = {
      id: documentId,
      document_type: DOC_TYPES.includes(docType as (typeof DOC_TYPES)[number]) ? docType : "entretien_importe",
      title,
      document_date: date,
      file_url: null,
      file_name: fileName,
      created_at: now,
      notes: JSON.stringify({
        kind: "entretien_import_v1",
        participants: extracted.manager_name || "",
        extra_notes: extracted.synthesis || extracted.wishes || "",
        synthesis: extracted.synthesis || "",
        signed_name: extracted.signed ? "Oui" : "",
        evaluation_grid: extracted.evaluation_grid,
        grid_insights: extracted.grid_insights,
      }),
    };
    const items: DemoFollowItem[] = [];
    if (createItems.includes("objectives")) {
      for (const row of extracted.objectives) {
        items.push({
          id: crypto.randomUUID(),
          kind: "objective",
          title: row.title,
          description: row.description,
          due_date: row.due_date,
          status: "in_progress",
          progress_pct: 0,
          metric_label: row.metric,
          start_value: 0,
          current_value: 0,
          target_value: row.target,
          visible_to_employee: true,
          created_at: now,
          updated_at: now,
        });
      }
    }
    if (createItems.includes("missions")) {
      for (const row of extracted.missions) {
        items.push({
          id: crypto.randomUUID(),
          kind: "mission",
          title: row.title,
          description: [row.owner ? `Pilote : ${row.owner}` : null, row.description].filter(Boolean).join("\n") || null,
          due_date: row.due_date,
          status: "in_progress",
          progress_pct: 40,
          metric_label: null,
          start_value: null,
          current_value: null,
          target_value: null,
          visible_to_employee: true,
          created_at: now,
          updated_at: now,
        });
      }
    }
    if (createItems.includes("training")) {
      for (const row of extracted.training_needs) {
        items.push({
          id: crypto.randomUUID(),
          kind: "formation",
          title: row.title,
          description: row.description,
          due_date: row.due_date,
          status: "pending",
          progress_pct: 0,
          metric_label: null,
          start_value: null,
          current_value: null,
          target_value: null,
          visible_to_employee: true,
          created_at: now,
          updated_at: now,
        });
      }
    }
    rememberDemoFollowImport(employeeId, { document, items });
    return NextResponse.json({ ok: true, documentId, nextDue: extracted.date ? addYearsIso(extracted.date, 4) : null, demo: true });
  }

  const { data: doc, error: docError } = await service
    .from("employee_hr_documents")
    .insert({
      employee_id: employeeId,
      organization_id: access.organizationId,
      document_type: DOC_TYPES.includes(docType as (typeof DOC_TYPES)[number]) ? docType : "entretien_importe",
      title,
      document_date: date,
      file_url: fileUrl,
      file_name: fileName,
      notes: JSON.stringify({
        kind: "entretien_import_v1",
        participants: extracted.manager_name || "",
        extra_notes: extracted.synthesis || extracted.wishes || "",
        synthesis: extracted.synthesis || "",
        signed_name: extracted.signed ? "Oui" : "",
        evaluation_grid: extracted.evaluation_grid,
        grid_insights: extracted.grid_insights,
      }),
    })
    .select("id")
    .single();
  if (docError) return NextResponse.json({ error: docError.message }, { status: 400 });

  const itemsToCreate: Array<Record<string, unknown>> = [];
  if (createItems.includes("objectives")) {
    for (const row of extracted.objectives) {
      itemsToCreate.push({
        organization_id: access.organizationId,
        employee_id: employeeId,
        profile_id: employee.profile_id ?? null,
        kind: "objective",
        title: row.title,
        description: row.description,
        due_date: row.due_date,
        metric_label: row.metric,
        target_value: row.target,
        current_value: 0,
        start_value: 0,
        visible_to_employee: true,
        source_interview_id: doc.id,
        created_by: access.userId,
        status: "in_progress",
      });
    }
  }
  if (createItems.includes("missions")) {
    for (const row of extracted.missions) {
      itemsToCreate.push({
        organization_id: access.organizationId,
        employee_id: employeeId,
        profile_id: employee.profile_id ?? null,
        kind: "mission",
        title: row.title,
        description: [row.owner ? `Pilote : ${row.owner}` : null, row.description].filter(Boolean).join("\n") || null,
        due_date: row.due_date,
        visible_to_employee: true,
        source_interview_id: doc.id,
        created_by: access.userId,
        status: "in_progress",
      });
    }
  }
  if (createItems.includes("training")) {
    for (const row of extracted.training_needs) {
      itemsToCreate.push({
        organization_id: access.organizationId,
        employee_id: employeeId,
        profile_id: employee.profile_id ?? null,
        kind: "formation",
        title: row.title,
        description: row.description,
        due_date: row.due_date,
        visible_to_employee: true,
        source_interview_id: doc.id,
        created_by: access.userId,
        status: "pending",
      });
    }
  }
  if (itemsToCreate.length) {
    await service.from("employee_missions").insert(itemsToCreate);
  }

  await service.from("employee_follow_imports").insert({
    organization_id: access.organizationId,
    employee_id: employeeId,
    source: payload.file ? "file" : "paste",
    raw_excerpt: String(payload.text ?? "").slice(0, 500),
    extracted_json: extracted,
    file_path: storagePath,
    created_by: access.userId,
  });

  const nextDue = extracted.date ? addYearsIso(extracted.date, 4) : null;
  return NextResponse.json({ ok: true, documentId: doc.id, nextDue });
}
