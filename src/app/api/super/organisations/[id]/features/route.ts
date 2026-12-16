import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { writeOrganizationFeature } from "@/lib/queries/organization-features";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


const FEATURE_TO_ACCESS_FIELD: Record<string, string> = {
  beyond_lms: "access_lms",
  beyond_connect: "access_connect",
  beyond_care: "access_care",
};

const SAAS_DASHBOARD_KEYS = ["beyond_rh", "beyond_lms", "beyond_connect"] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const isAdmin = await isSuperAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }

  const supabase = getServiceRoleClient();
  if (!supabase) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  try {
    const { id: orgId } = await params;
    const body = (await request.json().catch(() => null)) as
      | { feature_key?: string; is_enabled?: boolean }
      | null;
    const featureKey = body?.feature_key;
    const isEnabled = body?.is_enabled;

    if (!orgId || !featureKey || typeof isEnabled !== "boolean") {
      return NextResponse.json({ error: "Payload invalide" }, { status: 400 });
    }

    const { data: org, error: orgError } = await supabase
      .from("organizations")
      .select("id")
      .eq("id", orgId)
      .maybeSingle();
    if (orgError) {
      return NextResponse.json({ error: orgError.message }, { status: 500 });
    }
    if (!org) {
      return NextResponse.json({ error: "Organisation introuvable" }, { status: 404 });
    }

    const { error: upsertError } = await writeOrganizationFeature(supabase, {
      orgId,
      featureKey,
      isEnabled,
    });
    if (upsertError) {
      console.error("[api/super/organisations/features] write:", upsertError);
      return NextResponse.json({ error: upsertError.message }, { status: 500 });
    }

    if ((SAAS_DASHBOARD_KEYS as readonly string[]).includes(featureKey)) {
      const { data: existingDashboard } = await supabase
        .from("organization_features")
        .select("feature_key")
        .eq("org_id", orgId)
        .in("feature_key", [...SAAS_DASHBOARD_KEYS]);
      const present = new Set((existingDashboard ?? []).map((row) => String(row.feature_key)));
      for (const key of SAAS_DASHBOARD_KEYS) {
        if (present.has(key)) continue;
        const { error: seedError } = await writeOrganizationFeature(supabase, {
          orgId,
          featureKey: key,
          isEnabled: false,
        });
        if (seedError) {
          console.error("[api/super/organisations/features] seed:", seedError);
        }
      }

      if (isEnabled) {
        const { error: openError } = await supabase
          .from("organizations")
          .update({ saas_access: true })
          .eq("id", orgId);
        if (openError && openError.code !== "42703" && !/saas_access/i.test(openError.message)) {
          console.error("[api/super/organisations/features] saas_access:", openError);
        }
      } else {
        const { data: saasRows } = await supabase
          .from("organization_features")
          .select("feature_key, is_enabled")
          .eq("org_id", orgId)
          .in("feature_key", [...SAAS_DASHBOARD_KEYS]);
        const rows = saasRows ?? [];
        const allClosed =
          SAAS_DASHBOARD_KEYS.every((key) => rows.some((row) => row.feature_key === key)) &&
          rows.every((row) => !row.is_enabled);
        if (allClosed) {
          const { error: closeError } = await supabase
            .from("organizations")
            .update({ saas_access: false })
            .eq("id", orgId);
          if (closeError && closeError.code !== "42703" && !/saas_access/i.test(closeError.message)) {
            console.error("[api/super/organisations/features] saas_access:", closeError);
          }
        }
      }
    }

    const accessField = FEATURE_TO_ACCESS_FIELD[featureKey];
    if (accessField) {
      const { data: memberships, error: membershipsError } = await supabase
        .from("org_memberships")
        .select("user_id")
        .eq("org_id", orgId);
      if (membershipsError) {
        return NextResponse.json({ error: membershipsError.message }, { status: 500 });
      }
      const userIds = (memberships || []).map((row) => row.user_id);
      if (userIds.length > 0) {
        const { error: updateError } = await supabase
          .from("profiles")
          .update({ [accessField]: isEnabled })
          .in("id", userIds);
        if (updateError) {
          return NextResponse.json({ error: updateError.message }, { status: 500 });
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[api/super/organisations/features] error:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
