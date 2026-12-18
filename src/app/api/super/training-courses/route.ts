import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServiceRoleClientOrFallback } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


const SELECT_COLS_LEGACY =
  "id,slug,title,short_description,long_description,domain,cover_url,duration,level,formats,objectives,skills,program,program_structure,prerequisites,audience,intra_price,inter_price,max_intra_participants,badge_name,badge_class_id,meta_description,seo_tags,faq,why_choose,instructors,page_blocks,sessions,benefits,case_studies,deliverables,methodology,illustrations,trainer_id,trainer_name,trainer_headline,trainer_photo_url,is_active,created_at,updated_at";
const SELECT_COLS_BASE = `${SELECT_COLS_LEGACY},recognition_type,recognition_detail,pedagogical_modality,pedagogical_modality_detail,financing_modalities,price_on_quote,results_method_override`;
const SELECT_COLS = `${SELECT_COLS_BASE},lms_course_id,catalog_surfaces,source`;
const SELECT_COLS_NO_LMS = `${SELECT_COLS_BASE},catalog_surfaces,source`;

function isCatalogSource(source: unknown) {
  return source == null || source === "catalogue";
}

export async function GET(request: NextRequest) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const isAdmin = await isSuperAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  const supabase = await getServiceRoleClientOrFallback();
  if (!supabase) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  const wantModule = new URL(request.url).searchParams.get("source") === "module";

  // Catalogue OF uniquement (exclure les Sur-mesure client).
  let selectCols = SELECT_COLS;
  let { data, error } = await supabase
    .from("training_courses")
    .select(selectCols)
    .is("organization_id", null)
    .order("title", { ascending: true });

  if (error && /recognition_type|pedagogical_modality|financing_modalities|price_on_quote|results_method_override/i.test(error.message)) {
    selectCols = `${SELECT_COLS_LEGACY},lms_course_id,source`;
    ({ data, error } = await supabase
      .from("training_courses")
      .select(selectCols)
      .is("organization_id", null)
      .order("title", { ascending: true }));
  }

  if (error && /catalog_surfaces/i.test(error.message)) {
    selectCols = selectCols.replace(/,?catalog_surfaces/, "");
    ({ data, error } = await supabase
      .from("training_courses")
      .select(selectCols)
      .is("organization_id", null)
      .order("title", { ascending: true }));
  }

  if (error && /lms_course_id/i.test(error.message)) {
    selectCols = selectCols.includes("recognition_type") ? SELECT_COLS_NO_LMS.replace(/,?catalog_surfaces/, "") : SELECT_COLS_LEGACY;
    ({ data, error } = await supabase
      .from("training_courses")
      .select(selectCols)
      .is("organization_id", null)
      .order("title", { ascending: true }));
  }

  if (error && /source/i.test(error.message)) {
    selectCols = selectCols.replace(/,?source/, "");
    ({ data, error } = await supabase
      .from("training_courses")
      .select(selectCols)
      .is("organization_id", null)
      .order("title", { ascending: true }));
  }

  if (error && /organization_id/i.test(error.message)) {
    ({ data, error } = await supabase
      .from("training_courses")
      .select(selectCols)
      .order("title", { ascending: true }));
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const courses = (data ?? []).filter(
    (row: { organization_id?: string | null; source?: string | null }) => {
      if (row.organization_id) return false;
      if (wantModule) return row.source === "module";
      return isCatalogSource(row.source);
    },
  );

  return NextResponse.json({ courses });
}

export async function POST(request: NextRequest) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const isAdmin = await isSuperAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  const supabase = await getServiceRoleClientOrFallback();
  if (!supabase) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  try {
    const body = await request.json();

    if (body.action === "create-blank") {
      const title = String(body.title ?? "Nouvelle formation").trim();
      const slugBase = String(body.slug ?? title)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const slug = slugBase || `formation-${Date.now()}`;
      const surfaces = Array.isArray(body.catalog_surfaces)
        ? (body.catalog_surfaces as unknown[]).map((item) => String(item)).filter(Boolean)
        : null;
      const insertRow: Record<string, unknown> = {
        slug,
        title,
        is_active: false,
        max_intra_participants: 12,
        instructors: [],
        program_structure: [],
        sessions: [],
        updated_at: new Date().toISOString(),
      };
      if (body.source === "module") insertRow.source = "module";
      if (surfaces?.length) insertRow.catalog_surfaces = surfaces;

      let { data, error } = await supabase
        .from("training_courses")
        .insert(insertRow)
        .select(SELECT_COLS)
        .single();

      if (error && /catalog_surfaces/i.test(error.message)) {
        const { catalog_surfaces: _surfaces, ...withoutSurfaces } = insertRow;
        ({ data, error } = await supabase.from("training_courses").insert(withoutSurfaces).select(SELECT_COLS).single());
      }

      if (error && /source/i.test(error.message)) {
        const { source: _source, ...withoutSource } = insertRow;
        ({ data, error } = await supabase.from("training_courses").insert(withoutSource).select(SELECT_COLS).single());
      }

      if (error && /lms_course_id/i.test(error.message)) {
        ({ data, error } = await supabase
          .from("training_courses")
          .insert(insertRow)
          .select(SELECT_COLS_BASE)
          .single());
      }

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ course: data });
    }

    if (body.action === "sync-catalog") {
      // Désactivé : réactivait le seed EDGE (~80 fiches). Utiliser POST /import (JSON/Excel).
      return NextResponse.json(
        {
          error:
            "L’import seed catalogue est désactivé. Utilisez « Importer JSON / Excel » pour ajouter des formations.",
        },
        { status: 410 },
      );
    }

    const payload = {
      slug: body.slug,
      title: body.title,
      short_description: body.short_description ?? null,
      long_description: body.long_description ?? null,
      domain: body.domain ?? null,
      cover_url: body.cover_url ?? null,
      duration: body.duration ?? null,
      level: body.level ?? null,
      formats: body.formats ?? null,
      objectives: body.objectives ?? null,
      skills: body.skills ?? null,
      program: body.program ?? null,
      prerequisites: body.prerequisites ?? null,
      audience: body.audience ?? null,
      intra_price: body.intra_price ?? null,
      inter_price: body.inter_price ?? null,
      max_intra_participants: body.max_intra_participants ?? 12,
      badge_name: body.badge_name ?? null,
      badge_class_id: body.badge_class_id ?? null,
      meta_description: body.meta_description ?? null,
      seo_tags: body.seo_tags ?? null,
      faq: body.faq ?? null,
      why_choose: body.why_choose ?? null,
      instructors: body.instructors ?? [],
      program_structure: body.program_structure ?? [],
      page_blocks: body.page_blocks ?? null,
      sessions: body.sessions ?? [],
      benefits: body.benefits ?? null,
      case_studies: body.case_studies ?? null,
      deliverables: body.deliverables ?? null,
      methodology: body.methodology ?? null,
      illustrations: body.illustrations ?? null,
      trainer_id: body.trainer_id ?? null,
      trainer_name: body.trainer_name ?? null,
      trainer_headline: body.trainer_headline ?? null,
      trainer_photo_url: body.trainer_photo_url ?? null,
      is_active: body.is_active ?? true,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase.from("training_courses").insert(payload).select().single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ course: data });
  } catch (error) {
    console.error("[api/super/training-courses] POST error:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
