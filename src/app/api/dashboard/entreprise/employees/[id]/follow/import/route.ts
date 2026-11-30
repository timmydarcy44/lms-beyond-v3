import { NextRequest, NextResponse } from "next/server";
import { generateJSON } from "@/lib/ai/openai-client";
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

const EXTRACT_PROMPT = `Tu extrais un compte rendu d'entretien RH déjà réalisé, pour reconstruire le suivi et le plan d'action lean.
N'invente jamais un champ : si tu ne le trouves pas, mets null ou [].
Ne recopie jamais d'email, de téléphone ou d'adresse.
Ne propose JAMAIS de recréer, modifier ou remplacer un test DISC, IDMC ou soft skills : ces résultats existent déjà et doivent seulement orienter le plan.
Types possibles : entretien_professionnel, entretien_parcours, entretien_annuel, point_etape.
Extrais les décisions : objectifs, missions / actions, besoins de formation, alignés sur les écarts des tests fournis.
JSON :
{
  "type": string|null,
  "date": "YYYY-MM-DD"|null,
  "manager_name": string|null,
  "wishes": string|null,
  "signed": boolean|null,
  "objectives": [{"title": string, "metric": string|null, "target": number|null}],
  "missions": [{"title": string, "description": string|null}],
  "training_needs": [{"title": string}]
}`;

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
      `Compte rendu (anonymisé) :\n${sanitized}\n\n${leanContextPromptBlock(lean)}`,
      undefined,
      EXTRACT_PROMPT,
    );
    if (!extracted) return NextResponse.json({ error: "Analyse indisponible pour le moment." }, { status: 503 });
    const parsed = normalizeExtract(extracted);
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
    return NextResponse.json({ extracted: parsed, nextLegal, text: raw.slice(0, 20_000) });
  }

  if (payload.action !== "commit") return NextResponse.json({ error: "Action inconnue" }, { status: 400 });

  const extracted = normalizeExtract(payload.extracted);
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
        extra_notes: extracted.wishes || "",
        signed_name: extracted.signed ? "Oui" : "",
      }),
    };
    const items: DemoFollowItem[] = [];
    if (createItems.includes("objectives")) {
      for (const row of extracted.objectives) {
        items.push({
          id: crypto.randomUUID(),
          kind: "objective",
          title: row.title,
          description: null,
          due_date: null,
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
          description: row.description,
          due_date: null,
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
          description: null,
          due_date: null,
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
        extra_notes: extracted.wishes || "",
        signed_name: extracted.signed ? "Oui" : "",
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
        description: row.description,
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

function normalizeExtract(raw: unknown) {
  const row = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const list = (value: unknown, keys: string[]) =>
    Array.isArray(value)
      ? value
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const obj = item as Record<string, unknown>;
            const title = String(obj.title ?? obj.name ?? "").trim();
            if (!title) return null;
            const out: Record<string, unknown> = { title };
            for (const key of keys) {
              if (key === "title") continue;
              const v = obj[key];
              out[key] = v == null || v === "" ? null : v;
            }
            return out;
          })
          .filter(Boolean)
      : [];
  return {
    type: row.type ? String(row.type) : null,
    date: row.date ? String(row.date).slice(0, 10) : null,
    manager_name: row.manager_name ? String(row.manager_name) : null,
    wishes: row.wishes ? String(row.wishes) : null,
    signed: typeof row.signed === "boolean" ? row.signed : null,
    objectives: list(row.objectives, ["title", "metric", "target"]) as Array<{
      title: string;
      metric: string | null;
      target: number | null;
    }>,
    missions: list(row.missions, ["title", "description"]) as Array<{ title: string; description: string | null }>,
    training_needs: list(row.training_needs, ["title"]) as Array<{ title: string }>,
  };
}
