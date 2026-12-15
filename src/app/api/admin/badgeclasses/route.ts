import { NextResponse } from "next/server";
import { prisma, resolveAndApplyDatabaseUrl } from "@/lib/prisma";
import { getDatabaseConfigError } from "@/lib/db/database-url";
import { requireRole } from "@/lib/auth/require-role";
import { BadgeClassStatus, ReceivabilityReviewMode } from "@prisma/client";
import { UserRole } from "@/lib/auth/user-role";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";
import { getBadgeCriteriaUrl, getBaseUrl } from "@/lib/openbadges/urls";
import { getServiceRoleClientOrFallback } from "@/lib/supabase/server";
import { parseBadgeEvaluationConfig } from "@/lib/openbadges/badge-class-payload";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import {
  canUseOpenBadgesSupabaseRepo,
  createBadgeClassViaSupabase,
  listBadgeClassesViaSupabase,
  OpenBadgesRpcUnavailableError,
} from "@/lib/openbadges/badge-repository";

const resolveIssuerForOrg = async (orgId: string) => {
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { id: true, name: true, slug: true },
  });
  if (!org) return null;

  const existing = await prisma.issuerProfile.findFirst({
    where: { orgId },
  });
  if (existing) return existing;

  const baseUrl = getBaseUrl().replace(/\/$/, "");
  const safeName = org.name?.trim() || "Organisation";
  let host = "localhost";
  try {
    host = new URL(baseUrl).hostname || host;
  } catch {
    // fallback host
  }
  const url = org.slug ? `${baseUrl}/organizations/${org.slug}` : baseUrl;
  const email = `no-reply@${host}`;
  const description = `Émetteur officiel de ${safeName}`;
  const imageUrl = `${baseUrl}/images/issuer-default.png`;

  try {
    return await prisma.issuerProfile.create({
      data: {
        orgId,
        name: safeName,
        url,
        email,
        description,
        imageUrl,
      },
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[issuer][resolve] create failed", {
        orgId,
        name: safeName,
        url,
        email,
        imageUrl,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
    if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
      const fallback = await prisma.issuerProfile.findFirst({ where: { orgId } });
      if (fallback) return fallback;
    }
    throw error;
  }
};

export async function POST(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  try {
    const headerOrgId = request.headers.get("x-org-id");
    if (!headerOrgId) {
      return NextResponse.json({ ok: false, error: "MISSING_ORG_ID" }, { status: 400 });
    }

    const auth = await requireRole(request, [UserRole.SUPER_ADMIN]);
    if (!auth.ok) return auth.response;

    let payload: any = null;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "VALIDATION_ERROR", details: ["JSON invalide"] },
        { status: 400 },
      );
    }
    if (!payload || typeof payload !== "object") {
      return NextResponse.json(
        { ok: false, error: "VALIDATION_ERROR", details: ["payload invalide"] },
        { status: 400 },
      );
    }
    const organizationId = payload.organizationId ?? payload.orgId;
    if (organizationId && organizationId !== headerOrgId) {
      return NextResponse.json({ ok: false, error: "ORG_MISMATCH" }, { status: 400 });
    }
    if (!organizationId) {
      return NextResponse.json(
        { ok: false, error: "VALIDATION_ERROR", details: ["organizationId manquant"] },
        { status: 400 },
      );
    }

    const receivabilityReviewMode = (payload.receivabilityReviewMode ?? "HUMAN") as ReceivabilityReviewMode;
    const requiresEnrollment = Boolean(payload.requiresEnrollment);
    const visibleInLearnerDashboard = requiresEnrollment
      ? false
      : Boolean(payload.visibleInLearnerDashboard);
    const requiredCourseId =
      typeof payload.requiredCourseId === "string" && payload.requiredCourseId.trim().length > 0
        ? payload.requiredCourseId.trim()
        : null;

    const allowedReviewModes: ReceivabilityReviewMode[] = ["HUMAN", "AI", "MIXED"];
    if (!allowedReviewModes.includes(receivabilityReviewMode)) {
      return NextResponse.json({ ok: false, error: "INVALID_REVIEW_MODE" }, { status: 400 });
    }

    const publishing = String(payload.status ?? "DRAFT").toUpperCase() === "ACTIVE";
    const validationIssues: string[] = [];
    if (!payload.name || String(payload.name).trim().length === 0) validationIssues.push("name manquant");
    if (publishing && (!payload.description || String(payload.description).trim().length === 0)) {
      validationIssues.push("description manquante");
    }
    if (!payload.receivability || typeof payload.receivability !== "object") {
      payload.receivability = { expectedModalities: "", aiEvaluationPrompt: "", methodConfigs: [] };
    }
    if (publishing && !payload.imageUrl && !payload.imageTemplateUrl) {
      validationIssues.push("imageUrl manquant");
    }

    if (requiresEnrollment && !requiredCourseId) {
      return NextResponse.json({ ok: false, error: "REQUIRED_COURSE_ID" }, { status: 400 });
    }
    if (!requiresEnrollment && requiredCourseId) {
      return NextResponse.json({ ok: false, error: "REQUIRED_COURSE_NOT_ALLOWED" }, { status: 400 });
    }
    const hasMethodConfigs =
      Array.isArray(payload.methodConfigs) && payload.methodConfigs.length > 0
      || Array.isArray(payload.receivability?.methodConfigs) && payload.receivability.methodConfigs.length > 0;

    if (
      (receivabilityReviewMode === "AI" || receivabilityReviewMode === "MIXED")
      && !hasMethodConfigs
      && (!payload.receivability?.aiEvaluationPrompt || payload.receivability.aiEvaluationPrompt.trim().length === 0)
    ) {
      return NextResponse.json({ ok: false, error: "AI_PROMPT_REQUIRED" }, { status: 400 });
    }

    if (validationIssues.length > 0) {
      return NextResponse.json(
        { ok: false, error: "VALIDATION_ERROR", details: validationIssues },
        { status: 400 },
      );
    }

    const evaluationConfig =
      Object.prototype.hasOwnProperty.call(payload, "level")
      || Object.prototype.hasOwnProperty.call(payload, "evaluationMethods")
      || Object.prototype.hasOwnProperty.call(payload, "validatorExpertId")
        ? parseBadgeEvaluationConfig(payload)
        : ({ ok: true as const, data: null } as const);

    if (requiresEnrollment && requiredCourseId) {
      const supabase = await getServiceRoleClientOrFallback();
      if (!supabase) {
        return NextResponse.json(
          { ok: false, error: "COURSE_LOOKUP_UNAVAILABLE" },
          { status: 503 },
        );
      }
      const { data: course, error } = await supabase
        .from("courses")
        .select("id")
        .eq("id", requiredCourseId)
        .maybeSingle();
      if (error) {
        return NextResponse.json({ ok: false, error: "COURSE_LOOKUP_FAILED" }, { status: 500 });
      }
      if (!course) {
        return NextResponse.json({ ok: false, error: "COURSE_NOT_FOUND" }, { status: 400 });
      }
    }

    const shouldAutofillCriteriaUrl =
      payload.criteriaUrl === undefined || payload.criteriaUrl === null || payload.criteriaUrl === "";
    const criteriaText =
      typeof payload.criteriaText === "string" && payload.criteriaText.trim().length > 0
        ? payload.criteriaText.trim()
        : null;
    const criteriaMarkdown =
      typeof payload.criteriaMarkdown === "string" && payload.criteriaMarkdown.trim().length > 0
        ? payload.criteriaMarkdown.trim()
        : null;

    if (publishing && !evaluationConfig.ok) {
      return NextResponse.json(
        { ok: false, error: "VALIDATION_ERROR", details: evaluationConfig.issues },
        { status: 400 },
      );
    }
    const evalData = evaluationConfig.ok ? evaluationConfig.data : null;
    const draftLevel =
      typeof payload.level === "number" && Number.isInteger(payload.level) ? payload.level : null;
    const orgId = organizationId ?? auth.user.orgId;

    if (canUseOpenBadgesSupabaseRepo()) {
      try {
        const badgeClass = await createBadgeClassViaSupabase({
          orgId,
          createdByUserId: auth.user.id,
          name: payload.name,
          description: String(payload.description ?? ""),
          imageUrl: payload.imageUrl ?? payload.imageTemplateUrl ?? null,
          imageTemplateUrl: payload.imageUrl ?? payload.imageTemplateUrl ?? "",
          criteriaUrl: shouldAutofillCriteriaUrl ? null : payload.criteriaUrl,
          criteriaText,
          criteriaMarkdown,
          alignment: payload.alignment ?? null,
          tags: Array.isArray(payload.tags) ? payload.tags : [],
          version: payload.version ?? 1,
          status: (payload.status as string) ?? "DRAFT",
          receivabilityReviewMode,
          requiresEnrollment,
          requiredCourseId: requiresEnrollment ? requiredCourseId : null,
          visibleInLearnerDashboard,
          level: evalData?.level ?? draftLevel,
          evaluationMethods: evalData?.evaluationMethods ?? (Array.isArray(payload.evaluationMethods) ? payload.evaluationMethods : []),
          validatorExpertId: evalData?.validatorExpertId ?? (typeof payload.validatorExpertId === "string" ? payload.validatorExpertId : null),
          failureRemediationCourseId:
            typeof payload.failureRemediationCourseId === "string" ? payload.failureRemediationCourseId : null,
          builder: payload.builder ?? null,
          achievementType: typeof payload.achievementType === "string" ? payload.achievementType : null,
          expiresAfterDays:
            payload.expiresAfterDays === null || typeof payload.expiresAfterDays === "number"
              ? payload.expiresAfterDays
              : null,
          criteria: Array.isArray(payload.criteria)
            ? payload.criteria.map((criterion: { id?: string; label: string; description?: string; expectedOutcome?: string; sortOrder?: number }, index: number) => ({
                ...(typeof criterion.id === "string" ? { id: criterion.id } : {}),
                label: criterion.label,
                description: criterion.description ?? null,
                expectedOutcome: criterion.expectedOutcome ?? null,
                sortOrder: Number(criterion.sortOrder ?? index),
              }))
            : [],
          receivability: payload.receivability
            ? {
                expectedModalities: evalData?.expectedModalities ?? String(payload.receivability.expectedModalities ?? ""),
                aiEvaluationPrompt: evalData?.aiEvaluationPrompt ?? String(payload.receivability.aiEvaluationPrompt ?? ""),
                methodConfigs: evalData?.methodConfigs ?? payload.receivability.methodConfigs ?? [],
              }
            : null,
          autofillCriteriaUrl: shouldAutofillCriteriaUrl,
          baseUrl: getBaseUrl(),
        });
        return NextResponse.json({ ok: true, badgeClass });
      } catch (supabaseErr) {
        if (!(supabaseErr instanceof OpenBadgesRpcUnavailableError)) {
          console.error("[badgeclasses][post][supabase]", supabaseErr);
          return NextResponse.json(
            {
              ok: false,
              error: "BADGE_CREATE_FAILED",
              message: supabaseErr instanceof Error ? supabaseErr.message : String(supabaseErr),
            },
            { status: 500 },
          );
        }
        console.warn("[badgeclasses][post] RPC indisponible, repli Prisma:", supabaseErr.message);
      }
    }

    if (!resolveAndApplyDatabaseUrl()) {
      return NextResponse.json(
        {
          ok: false,
          error: "OPEN_BADGES_STORAGE_UNAVAILABLE",
          message: [
            "Exécutez supabase/migrations/20260527130000_open_badges_admin_columns.sql dans le SQL Editor Supabase,",
            "ou configurez DATABASE_URL pour le mode Prisma (optionnel).",
          ].join(" "),
        },
        { status: 503 },
      );
    }

    const issuer = await resolveIssuerForOrg(orgId);
    if (!issuer) {
      return NextResponse.json({ ok: false, error: "ORG_NOT_FOUND" }, { status: 400 });
    }

    const badgeClass = await prisma.$transaction(async (tx) => {
      const created = await tx.badgeClass.create({
        data: {
          orgId: auth.user.orgId,
          issuerId: issuer.id,
          createdByUserId: auth.user.id,
          name: payload.name,
          description: payload.description,
          imageTemplateUrl: payload.imageUrl ?? payload.imageTemplateUrl ?? null,
          imageUrl: payload.imageUrl ?? null,
          criteriaUrl: shouldAutofillCriteriaUrl ? null : payload.criteriaUrl,
          criteriaText,
          criteriaMarkdown,
          alignment: payload.alignment ?? null,
          tags: Array.isArray(payload.tags) ? payload.tags : [],
          version: payload.version ?? 1,
          status: (payload.status as BadgeClassStatus) ?? "DRAFT",
          receivabilityReviewMode,
          requiresEnrollment,
          requiredCourseId: requiresEnrollment ? requiredCourseId : null,
          visibleInLearnerDashboard,
          level: evalData?.level ?? null,
          evaluationMethods: evalData?.evaluationMethods ?? [],
          validatorExpertId: evalData?.validatorExpertId ?? null,
        },
      });

      if (shouldAutofillCriteriaUrl) {
        await tx.badgeClass.update({
          where: { id: created.id },
          data: { criteriaUrl: getBadgeCriteriaUrl(created.id) },
        });
      }

      if (Array.isArray(payload.criteria) && payload.criteria.length > 0) {
        await tx.badgeCriteria.createMany({
          data: payload.criteria.map((criterion: any) => ({
            badgeClassId: created.id,
            label: criterion.label,
            description: criterion.description ?? null,
            sortOrder: Number(criterion.sortOrder ?? 0),
          })),
        });
      }

      if (payload.receivability && evalData) {
        await tx.badgeReceivability.create({
          data: {
            badgeClassId: created.id,
            expectedModalities: evalData.expectedModalities,
            aiEvaluationPrompt: evalData.aiEvaluationPrompt,
            methodConfigs: evalData.methodConfigs,
          },
        });
      }

      return created;
    });

    return NextResponse.json({ ok: true, badgeClass });
  } catch (error) {
    console.error("[badgeclasses][post] error", {
      message: error instanceof Error ? error.message : String(error),
      name: error instanceof Error ? error.name : undefined,
    });
    if (error instanceof PrismaClientKnownRequestError) {
      console.error("[badgeclasses][post] prisma error details", { code: error.code, meta: error.meta });
      if (error.code === "P2002") {
        const target = Array.isArray(error.meta?.target) ? error.meta?.target.join(",") : "";
        const field = target.includes("name") ? "name" : target.includes("slug") ? "slug" : undefined;
        const message = field === "name"
          ? "Un badge avec ce nom existe déjà pour cette organisation."
          : "Conflit d’unicité.";
        return NextResponse.json(
          { ok: false, error: "CONFLICT", code: error.code, message, field },
          { status: 409 },
        );
      }
      if (error.code === "P2003") {
        const fieldName = typeof error.meta?.field_name === "string" ? error.meta.field_name : undefined;
        return NextResponse.json(
          { ok: false, error: "FK_INVALID", code: error.code, message: "Clé étrangère invalide.", field: fieldName },
          { status: 400 },
        );
      }
      return NextResponse.json(
        { ok: false, error: "INTERNAL_ERROR", code: error.code, message: "Erreur base de données." },
        { status: 500 },
      );
    }
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  try {
    const auth = await requireRole(request, [UserRole.SUPER_ADMIN]);
    if (!auth.ok) return auth.response;

    const url = new URL(request.url);
    const queryOrgId = url.searchParams.get("organizationId");
    if (queryOrgId && queryOrgId !== auth.user.orgId) {
      return NextResponse.json({ error: "ORG_MISMATCH", details: "organizationId mismatch" }, { status: 400 });
    }

    if (canUseOpenBadgesSupabaseRepo()) {
      try {
        const badgeClasses = await listBadgeClassesViaSupabase(auth.user.orgId);
        return NextResponse.json({ ok: true, badgeClasses }, { status: 200 });
      } catch (supabaseErr) {
        if (!(supabaseErr instanceof OpenBadgesRpcUnavailableError)) {
          throw supabaseErr;
        }
      }
    }

    if (!resolveAndApplyDatabaseUrl()) {
      return NextResponse.json({ ok: true, badgeClasses: [] }, { status: 200 });
    }

    const badgeClasses = await prisma.badgeClass.findMany({
      where: { orgId: auth.user.orgId },
      include: {
        issuer: true,
        criteria: { orderBy: { sortOrder: "asc" } },
        receivability: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ ok: true, badgeClasses: badgeClasses ?? [] }, { status: 200 });
  } catch (error) {
    // Si la table n'existe pas (migration manquante), on ne fait pas planter l'admin UI.
    console.error("[badgeclasses][get] error", {
      message: error instanceof Error ? error.message : String(error),
      name: error instanceof Error ? error.name : undefined,
    });
    if (error instanceof PrismaClientKnownRequestError) {
      console.error("[badgeclasses][get] prisma error details", { code: error.code, meta: error.meta });
      // Prisma: "The table `...` does not exist in the current database."
      if (error.code === "P2021") {
        return NextResponse.json({ ok: true, badgeClasses: [] }, { status: 200 });
      }
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
