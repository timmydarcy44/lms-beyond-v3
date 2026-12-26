import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { CFA_SPECIALIZATIONS } from "@/lib/cfa-applications";
import { isContributorRole, parseContributorProfile, withContributorProfile, type ContributorRole } from "@/lib/expert/contributor-profile";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServiceRoleClientOrFallback } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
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
    const { id } = await params;
    const body = await request.json();
    const action = body.action as string;

    const { data: expert, error: fetchError } = await supabase
      .from("experts")
      .select("id,is_active,references,specialties,certification_status,is_certified_beyond,is_care_expert,public_slug,first_name,last_name")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !expert) {
      return NextResponse.json({ error: "Expert introuvable" }, { status: 404 });
    }

    let patch: Record<string, unknown> = {};
    let references = Array.isArray(expert.references) ? [...expert.references] : [];

    if (action === "delete") {
      // Soft-delete d’abord (is_active), puis tentative de suppression définitive.
      await supabase.from("experts").update({ is_active: false }).eq("id", id);
      const { error: deleteError } = await supabase.from("experts").delete().eq("id", id);
      if (deleteError) {
        // FK : on garde le soft-delete et on masque via review_status.
        const { error: softError } = await supabase
          .from("experts")
          .update({ is_active: false, review_status: "rejected" })
          .eq("id", id);
        if (softError) {
          return NextResponse.json(
            { error: softError.message || deleteError.message || "Suppression impossible" },
            { status: 500 },
          );
        }
        revalidatePath("/super/experts");
        revalidatePath(`/super/experts/${id}`);
        revalidatePath("/admin/experts");
        return NextResponse.json({
          success: true,
          softDeleted: true,
          message: "Profil désactivé (lié à d’autres données).",
        });
      }
      revalidatePath("/super/experts");
      revalidatePath("/admin/experts");
      return NextResponse.json({ success: true, deleted: true });
    } else if (action === "toggle_active") {
      patch.is_active = !expert.is_active;
    } else if (action === "set_certified") {
      patch.certification_status = "certified";
      patch.is_certified_beyond = true;
    } else if (action === "toggle_care") {
      const next = !Boolean(expert.is_care_expert);
      patch.is_care_expert = next;
      const membership = await supabase.from("expert_memberships").upsert(
        {
          expert_id: id,
          pole: "care",
          status: next ? "active" : "suspended",
          joined_at: next ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "expert_id,pole" },
      );
      if (membership.error && !/does not exist|schema cache|42P01|PGRST205/i.test(membership.error.message)) {
        console.error("[toggle_care] memberships", membership.error.message);
      }
      if (next) {
        try {
          const { ensureCareProfile } = await import("@/lib/care/ensure-profile");
          await ensureCareProfile(supabase, id);
          await supabase
            .from("care_profiles")
            .update({ is_care: true, published: true, updated_at: new Date().toISOString() })
            .eq("expert_id", id);
        } catch (error) {
          console.error("[toggle_care] care_profiles", error);
        }
      } else {
        await supabase
          .from("care_profiles")
          .update({ is_care: false, published: false, updated_at: new Date().toISOString() })
          .eq("expert_id", id);
      }
    } else if (action === "set_assignments") {
      const known = new Map<string, string>(CFA_SPECIALIZATIONS.map((item) => [item.value, item.label]));
      const knownLabels = new Set<string>(known.values());
      const selected = Array.isArray(body.cursus)
        ? body.cursus.map((value: unknown) => String(value)).filter((value: string) => known.has(value))
        : [];
      const kept = Array.isArray(expert.specialties)
        ? expert.specialties.filter((item: unknown) => !knownLabels.has(String(item)))
        : [];
      patch.specialties = [...kept, ...selected.map((value: string) => known.get(value))];
      const badges = Array.isArray(body.openBadges) ? body.openBadges : [];
      patch.open_badges = badges
        .map((badge: { id?: unknown; name?: unknown }) => ({
          id: String(badge?.id ?? ""),
          name: String(badge?.name ?? ""),
        }))
        .filter((badge: { id: string; name: string }) => badge.id && badge.name);
      const roles = Array.isArray(body.roles)
        ? body.roles.map((value: unknown) => String(value)).filter(isContributorRole)
        : [];
      const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() : "";
      const currentProfile = parseContributorProfile(references, null);
      const showOnHomepage = body.showOnHomepage === true;
      const homepageOrder = Number(body.homepageOrder);
      patch.headline = jobTitle || null;
      patch.show_on_homepage = showOnHomepage;
      patch.homepage_order = Number.isFinite(homepageOrder) ? homepageOrder : null;
      patch.references = withContributorProfile(references, {
        roles: roles as ContributorRole[],
        jobTitle,
        companyLogoUrl: currentProfile.companyLogoUrl,
        showOnHomepage,
        homepageOrder: Number.isFinite(homepageOrder) ? homepageOrder : null,
      });
    } else if (action === "update_referential") {
      const list = (value: unknown) =>
        Array.isArray(value) ? value.map((item: unknown) => String(item).trim()).filter(Boolean) : [];
      const knownLabels = new Set<string>(CFA_SPECIALIZATIONS.map((item) => item.label));
      const keptCursus = Array.isArray(expert.specialties)
        ? expert.specialties.filter((item: unknown) => knownLabels.has(String(item)))
        : [];
      const skills = list(body.specialties).filter((item: string) => !knownLabels.has(item));
      patch.specialties = [...skills, ...keptCursus];
      patch.formats_supported = list(body.formats);
      patch.regions = list(body.zones);
      patch.languages = list(body.languages);
      const metaIndex = references.findIndex(
        (item) => item && typeof item === "object" && (item as { _type?: string })._type === "edge_registration_meta",
      );
      const meta: Record<string, unknown> =
        metaIndex >= 0 && references[metaIndex] && typeof references[metaIndex] === "object"
          ? { ...(references[metaIndex] as Record<string, unknown>) }
          : { _type: "edge_registration_meta" };
      meta.audiences = list(body.audiences);
      meta.languages = list(body.languages);
      meta.availabilities = list(body.availabilities);
      meta.geographic_zones = list(body.zones);
      meta.domains = list(body.domains);
      if (metaIndex >= 0) references[metaIndex] = meta;
      else references.push(meta);
      patch.references = references;
    } else if (action === "verify_public") {
      const { getSession } = await import("@/lib/auth/session");
      const session = await getSession();
      patch.verified_at = new Date().toISOString();
      patch.verified_by = session?.id ?? null;
    } else if (action === "unverify_public") {
      patch.verified_at = null;
      patch.verified_by = null;
    } else if (action === "set_public_slug") {
      const { nextExpertSlug, slugifyExpertName } = await import("@/lib/expert/public-slug");
      const requested = String(body.slug ?? "").trim().toLowerCase();
      const base = requested || slugifyExpertName(String(expert.first_name ?? ""), String(expert.last_name ?? ""));
      const takenRows = await supabase.from("experts").select("public_slug").neq("id", id);
      const taken = new Set((takenRows.data ?? []).map((row) => String(row.public_slug ?? "")).filter(Boolean));
      patch.public_slug = nextExpertSlug(base, taken);
    } else if (action === "set_proposal_public_fields") {
      const proposalId = String(body.proposalId ?? "");
      const durationLabel = String(body.durationLabel ?? "").trim();
      const domain = String(body.domain ?? "").trim();
      const indicative = body.indicativePriceHt;
      const indicativePriceHt =
        indicative === "" || indicative == null ? null : Number(indicative);
      const { error: proposalError } = await supabase
        .from("expert_formation_proposals")
        .update({
          duration_label: durationLabel || null,
          domain: domain || null,
          indicative_price_ht: Number.isFinite(indicativePriceHt) ? indicativePriceHt : null,
        })
        .eq("id", proposalId)
        .eq("expert_id", id);
      if (proposalError) return NextResponse.json({ error: proposalError.message }, { status: 500 });
      revalidatePath(`/super/experts/${id}`);
      revalidatePath(`/experts/${expert.public_slug || id}`);
      return NextResponse.json({ success: true });
    } else if (action === "moderate_review") {
      const reviewId = String(body.reviewId ?? "");
      const published = body.published === true;
      const session = await (await import("@/lib/auth/session")).getSession();
      const { error: reviewError } = await supabase
        .from("expert_reviews")
        .update({
          published,
          moderated_at: new Date().toISOString(),
          moderated_by: session?.id ?? null,
        })
        .eq("id", reviewId)
        .eq("expert_id", id);
      if (reviewError) {
        return NextResponse.json(
          {
            error: /published|moderated_at|schema cache|PGRST204/i.test(reviewError.message)
              ? "Collez supabase/migrations/20261209093000_public_expert_page.sql dans Supabase (colonnes published / moderated_at)."
              : reviewError.message,
          },
          { status: 500 },
        );
      }
      revalidatePath(`/super/experts/${id}`);
      revalidatePath(`/experts/${expert.public_slug || id}`);
      return NextResponse.json({ success: true });
    } else if (action === "add_note") {
      const note = typeof body.note === "string" ? body.note.trim() : "";
      if (!note) {
        return NextResponse.json({ error: "Note vide" }, { status: 400 });
      }
      references = [
        ...references,
        { _type: "edge_review_note", action: "internal_note", message: note, at: new Date().toISOString() },
      ];
      patch.references = references;
    } else {
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });
    }

    let { error: updateError } = await supabase.from("experts").update(patch).eq("id", id);
    if (updateError && /show_on_homepage|homepage_order|schema cache|PGRST204|languages|tagline|verified_at|verified_by|public_slug|approach_points/i.test(updateError.message)) {
      const withoutColumns = { ...patch };
      delete withoutColumns.show_on_homepage;
      delete withoutColumns.homepage_order;
      if (/languages|tagline|verified_at|verified_by|public_slug|approach_points/i.test(updateError.message)) {
        delete withoutColumns.languages;
        delete withoutColumns.tagline;
        delete withoutColumns.verified_at;
        delete withoutColumns.verified_by;
        delete withoutColumns.public_slug;
        delete withoutColumns.approach_points;
      }
      ({ error: updateError } = await supabase.from("experts").update(withoutColumns).eq("id", id));
    }
    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    revalidatePath("/super/experts");
    revalidatePath(`/super/experts/${id}`);
    revalidatePath("/care/praticiens");
    revalidatePath("/admin/experts");
    revalidatePath(`/admin/experts/${id}`);
    revalidatePath(`/experts/${String(patch.public_slug || expert.public_slug || id)}`);
    revalidatePath("/sitemap.xml");
    if (action === "set_assignments") {
      revalidatePath("/ecole/ntc/ai-business");
      revalidatePath("/ecole/ntc/business-sport");
      revalidatePath("/ecole/ntc/real-estate");
      revalidatePath("/ecole/ntc/product-builder");
      revalidatePath("/ecole/mem/retail-experience");
      revalidatePath("/ecole/mem/merchandising");
      revalidatePath("/ecole/mem/luxury-premium");
      revalidatePath("/ecole/mem/sport-retail");
      revalidatePath("/ecole/rem/ai-management");
      revalidatePath("/ecole/rem/business-performance");
      revalidatePath("/ecole/rem/transition-innovation");
      revalidatePath("/ecole/rdc/growth-acquisition");
      revalidatePath("/ecole/rdc/entrepreneurship");
      revalidatePath("/ecole/rdc/international-business");
      revalidatePath("/ecole/rdc/strategic-partnerships");
      revalidatePath("/ecole/rpms/pilotage-medico-social");
      revalidatePath("/ecole/sama/secretariat-medico-social");
      revalidatePath("/edge-lab/ecole/ntc/ai-business");
      revalidatePath("/edge-lab/ecole/ntc/business-sport");
      revalidatePath("/edge-lab/ecole/ntc/real-estate");
      revalidatePath("/edge-lab/ecole/ntc/product-builder");
      revalidatePath("/edge-lab/ecole/mem/retail-experience");
      revalidatePath("/edge-lab/ecole/mem/merchandising");
      revalidatePath("/edge-lab/ecole/mem/luxury-premium");
      revalidatePath("/edge-lab/ecole/mem/sport-retail");
      revalidatePath("/edge-lab/ecole/rem/ai-management");
      revalidatePath("/edge-lab/ecole/rem/business-performance");
      revalidatePath("/edge-lab/ecole/rem/transition-innovation");
      revalidatePath("/edge-lab/ecole/rdc/growth-acquisition");
      revalidatePath("/edge-lab/ecole/rdc/entrepreneurship");
      revalidatePath("/edge-lab/ecole/rdc/international-business");
      revalidatePath("/edge-lab/ecole/rdc/strategic-partnerships");
      revalidatePath("/edge-lab/ecole/rpms/pilotage-medico-social");
      revalidatePath("/edge-lab/ecole/sama/secretariat-medico-social");
      revalidatePath("/");
      revalidatePath("/edge-lab");
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[api/super/experts/actions] error:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
