"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Award, Globe, MapPin, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { syncCareProfileFromExpertAccount } from "@/app/dashboard/expert/space-actions";
import { syncCareParcours } from "@/lib/care/expert-actions";
import type { CareListingSettings } from "@/lib/care/listing-settings";
import { CARE_PUBLICS, careCompleteness } from "@/lib/care/completeness";
import { CarePhotoField } from "@/components/expert/care-photo-field";
import { ExpertFileUpload } from "@/components/expert/expert-file-upload";
import {
  emptyExperience,
  emptyTraining,
  keepNonExperienceReferences,
  parseExpertExperiences,
  parseExpertTrainings,
  serializeExpertExperiences,
  serializeExpertTrainings,
  type ExpertExperience,
  type ExpertTraining,
} from "@/lib/expert/expert-experiences";
import { CARE_DOMAINS, isCareDomain } from "@/lib/care/domains";
import { CARE_PAYMENT_LABELS, CARE_PAYMENT_OPTIONS, normalizeCarePayments } from "@/lib/care/profile-format";
import { useExpertAccess } from "@/components/expert/expert-access-provider";
import { useSupabase } from "@/components/providers/supabase-provider";
import { edgeCertificationLabel, isEdgeCertified } from "@/lib/expert/expert-certification";
import { expertReviewStatusLabel } from "@/lib/expert/expert-access";
import {
  computeProfileCompletion,
  mergeRegistrationMeta,
  parseRegistrationMeta,
} from "@/lib/expert/expert-registration-meta";
import { EXPERT_PROFILE_SELECT_TIERS, isMissingColumnError } from "@/lib/expert/expert-profile-select";
import {
  EXPERT_AUDIENCES,
  EXPERT_AVAILABILITY_OPTIONS,
  EXPERT_EXPERIENCE_OPTIONS,
  EXPERT_GEOGRAPHIC_ZONES,
  EXPERT_INTERVENTION_FORMATS,
  EXPERT_LANGUAGE_OPTIONS,
} from "@/lib/expert/specialties-referential";
import { cn } from "@/lib/utils";

function toggleInList(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

export function ExpertProfileEditor({
  careListing = null,
  variant = "expert",
}: {
  careListing?: CareListingSettings | null;
  variant?: "expert" | "praticien";
}) {
  const { expert: ctxExpert } = useExpertAccess();
  const supabase = useSupabase();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [headline, setHeadline] = useState("");
  const [tagline, setTagline] = useState("");
  const [approachPoints, setApproachPoints] = useState<Array<{ title: string; line: string }>>([
    { title: "", line: "" },
    { title: "", line: "" },
    { title: "", line: "" },
  ]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [dailyRate, setDailyRate] = useState("");
  const [legalName, setLegalName] = useState("");
  const [siret, setSiret] = useState("");
  const [legalAddress, setLegalAddress] = useState("");
  const [legalPhone, setLegalPhone] = useState("");
  const [legalEmail, setLegalEmail] = useState("");
  const [vatLiable, setVatLiable] = useState(false);
  const praticien = variant === "praticien";

  const [domains, setDomains] = useState<string[]>([]);
  const [primaryDomain, setPrimaryDomain] = useState("");
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  const [audiences, setAudiences] = useState<string[]>([]);

  const [geographicZones, setGeographicZones] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [availabilities, setAvailabilities] = useState<string[]>([]);
  const [yearsExperience, setYearsExperience] = useState("");

  const [experiences, setExperiences] = useState<ExpertExperience[]>([emptyExperience()]);
  const [trainings, setTrainings] = useState<ExpertTraining[]>([emptyTraining()]);
  const [customDomainDraft, setCustomDomainDraft] = useState("");
  const [customCareDomain, setCustomCareDomain] = useState("");
  const originalReferences = useRef<unknown[]>([]);
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [wantsCertification, setWantsCertification] = useState(false);
  const [customSkill, setCustomSkill] = useState("");
  const [certificationStatus, setCertificationStatus] = useState<string | null>(null);

  const [carePublished, setCarePublished] = useState(Boolean(careListing?.published));
  const [careTagline, setCareTagline] = useState(careListing?.tagline ?? "");
  const [careApproach, setCareApproach] = useState(careListing?.approach ?? "");
  const [careCity, setCareCity] = useState(careListing?.city ?? "");
  const [careAddress, setCareAddress] = useState(careListing?.address ?? "");
  const [carePublics, setCarePublics] = useState<string[]>(careListing?.publics ?? []);
  const [careDomains, setCareDomains] = useState<string[]>(careListing?.careDomains ?? []);
  const [careNotice, setCareNotice] = useState(String(careListing?.cancellationHours ?? 24));
  const [carePayments, setCarePayments] = useState<string[]>(normalizeCarePayments(careListing?.paymentMethods));
  const [bioLong, setBioLong] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);
  const autosaveEnabled = useRef(false);

  const hydrateFromRow = useCallback((data: Record<string, unknown>, userEmail?: string) => {
    const meta = parseRegistrationMeta(data.references);
    setFirstName(String(data.first_name ?? ctxExpert.first_name ?? "").trim());
    setLastName(String(data.last_name ?? ctxExpert.last_name ?? "").trim());
    setEmail(String(data.email ?? userEmail ?? ctxExpert.email ?? "").trim());
    setHeadline(String(data.headline ?? ctxExpert.headline ?? "").trim());
    setTagline(String(data.tagline ?? ctxExpert.tagline ?? "").trim().slice(0, 160));
    const points = Array.isArray(data.approach_points) ? data.approach_points : [];
    setApproachPoints(
      [0, 1, 2].map((index) => {
        const item = points[index] as { title?: unknown; line?: unknown } | undefined;
        return { title: String(item?.title ?? "").trim(), line: String(item?.line ?? "").trim() };
      }),
    );
    setAvatarUrl(
      String(data.avatar_url ?? data.photo_url ?? meta?.photo_url ?? ctxExpert.avatar_url ?? "").trim(),
    );
    setLinkedinUrl(String(data.linkedin_url ?? meta?.linkedin_url ?? ctxExpert.linkedin_url ?? "").trim());
    setBio(String(data.bio ?? ctxExpert.bio ?? "").trim());
    setBioLong(String(data.bio_long ?? meta?.bio_long ?? "").trim());
    setWebsiteUrl(String(data.website_url ?? meta?.website_url ?? "").trim());
    setDailyRate(
      data.daily_rate != null
        ? String(data.daily_rate)
        : meta?.daily_rate != null
          ? String(meta.daily_rate)
          : "",
    );
    setLegalName(meta?.legal_name ?? "");
    setSiret(meta?.siret ?? "");
    setLegalAddress(meta?.legal_address ?? "");
    setLegalPhone(meta?.legal_phone ?? "");
    setLegalEmail(meta?.legal_email ?? "");
    setVatLiable(meta?.vat_liable === true);
    setDomains(meta?.domains?.length ? meta.domains : ((data.specialties as string[]) ?? ctxExpert.specialties ?? []));
    setPrimaryDomain(meta?.primary_domain ?? meta?.domains?.[0] ?? "");
    setSpecialties((data.specialties as string[]) ?? ctxExpert.specialties ?? []);
    setFormats((data.formats_supported as string[]) ?? ctxExpert.formats_supported ?? []);
    setAudiences(meta?.audiences ?? []);
    setGeographicZones(
      meta?.geographic_zones?.length ? meta.geographic_zones : ((data.regions as string[]) ?? ctxExpert.regions ?? []),
    );
    setLanguages(
      Array.isArray(data.languages) && data.languages.length ? (data.languages as string[]) : (meta?.languages ?? []),
    );
    setAvailabilities(meta?.availabilities ?? []);
    setYearsExperience(meta?.years_experience ?? "");
    originalReferences.current = Array.isArray(data.references)
      ? data.references
      : Array.isArray(ctxExpert.references)
        ? ctxExpert.references
        : [];
    const loadedExperiences = parseExpertExperiences(originalReferences.current);
    setExperiences(loadedExperiences.length ? loadedExperiences : [emptyExperience()]);
    const loadedTrainings = parseExpertTrainings(originalReferences.current);
    setTrainings(loadedTrainings.length ? loadedTrainings : [emptyTraining()]);
    const customCare = meta?.care_custom_domains ?? [];
    if (careListing?.careDomains?.length || customCare.length) {
      setCareDomains([...new Set([...(careListing?.careDomains ?? []), ...customCare])]);
    }
    if (meta?.payment_methods?.length || careListing?.paymentMethods?.length) {
      setCarePayments(normalizeCarePayments(meta?.payment_methods?.length ? meta.payment_methods : careListing?.paymentMethods));
    }
    setReviewStatus(String(data.review_status ?? ctxExpert.review_status ?? "pending_review"));
    setIsActive(data.is_active === true || ctxExpert.is_active === true);
    setWantsCertification(data.wants_certification === true || ctxExpert.wants_certification === true);
    setCertificationStatus(String(data.certification_status ?? ctxExpert.certification_status ?? ""));
  }, [careListing, ctxExpert]);
  const hydrateRef = useRef(hydrateFromRow);
  hydrateRef.current = hydrateFromRow;

  useEffect(() => {
    if (hydrated.current) return;
    hydrateFromRow(ctxExpert as Record<string, unknown>, undefined);
    hydrated.current = true;
    setLoading(false);
  }, [ctxExpert, hydrateFromRow]);

  useEffect(() => {
    if (loading) return;
    const hash = window.location.hash.replace("#", "");
    if (!hash) return;
    document.getElementById(hash)?.scrollIntoView({ block: "center" });
  }, [loading]);

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const ids = [...new Set([ctxExpert.id, userData.user?.id].filter(Boolean) as string[])];
        const email = userData.user?.email ?? "";

        let row: Record<string, unknown> | null = null;
        lookup: for (const select of EXPERT_PROFILE_SELECT_TIERS) {
          for (const id of ids) {
            const { data, error } = await supabase.from("experts").select(select).eq("id", id).maybeSingle();
            if (!error && data) {
              row = data as Record<string, unknown>;
              break lookup;
            }
            if (error && !isMissingColumnError(error)) break lookup;
          }
          if (!row && email) {
            const { data, error } = await supabase.from("experts").select(select).ilike("email", email).maybeSingle();
            if (!error && data) {
              row = data as Record<string, unknown>;
              break;
            }
          }
        }

        if (!cancelled && row && !hydrated.current) {
          hydrateRef.current(row, userData.user?.email);
          hydrated.current = true;
        }
      } catch {
        /* Le contexte layout fournit déjà le profil — pas d'erreur affichée */
      } finally {
        if (!cancelled) {
          setLoading(false);
          autosaveEnabled.current = true;
        }
      }
    }
    refresh();
    return () => {
      cancelled = true;
    };
  }, [ctxExpert.id, supabase]);

  const name = useMemo(() => `${firstName} ${lastName}`.trim() || "Votre nom", [firstName, lastName]);
  const careGauge = useMemo(
    () =>
      careCompleteness({
        avatar_url: avatarUrl,
        tagline: careTagline,
        bio,
        approach: careApproach || bioLong,
        domains: careDomains,
        city: careCity,
        offers_cabinet: formats.some((item) => /cabinet|presentiel|sur site/i.test(item)),
        offers_visio: formats.some((item) => /visio|distanciel|en ligne/i.test(item)),
        services: (careListing?.serviceNames ?? []).map((serviceName) => ({ name: serviceName, active: true, price_cents: 1 })),
      }),
    [avatarUrl, bio, bioLong, careApproach, careCity, careDomains, careListing?.serviceNames, careTagline, formats],
  );
  const completionPct = computeProfileCompletion({
    firstName,
    lastName,
    headline,
    bio,
    avatarUrl,
    specialties,
    formats,
    domains,
    zones: geographicZones,
    languages,
  });
  const certified = isEdgeCertified({
    certification_status: certificationStatus,
    is_certified_beyond: ctxExpert.is_certified_beyond,
  });

  const persistProfile = useCallback(async (opts?: { syncPublic?: boolean }) => {
    const syncPublic = opts?.syncPublic === true;
    setSaveState("saving");
    try {
      const primary = primaryDomain.trim();
      const nextDomains = primary && !domains.includes(primary) ? [...domains, primary] : domains;
      const nextSpecialties = primary && !specialties.includes(primary) ? [...specialties, primary] : specialties;
      const customCareDomains = careDomains.filter((item) => !isCareDomain(item));
      const payments = normalizeCarePayments(carePayments);
      const metaPatch = {
        primary_domain: primary || nextDomains[0] || null,
        secondary_domains: nextDomains.filter((d) => d !== primary),
        domains: nextDomains,
        care_custom_domains: customCareDomains,
        payment_methods: payments,
        audiences,
        years_experience: yearsExperience || null,
        geographic_zones: geographicZones,
        languages,
        availabilities,
        photo_url: avatarUrl || null,
        linkedin_url: linkedinUrl || null,
        bio_long: bioLong.trim() || null,
        website_url: websiteUrl.trim() || null,
        daily_rate: dailyRate.trim() ? Number(dailyRate) : null,
        legal_name: legalName.trim() || null,
        siret: siret.replace(/\s+/g, "") || null,
        legal_address: legalAddress.trim() || null,
        legal_phone: legalPhone.trim() || null,
        legal_email: legalEmail.trim() || null,
        vat_liable: vatLiable,
      };

      const refsWithMeta = mergeRegistrationMeta(
        [
          ...keepNonExperienceReferences(originalReferences.current),
          ...serializeExpertExperiences(experiences),
          ...serializeExpertTrainings(trainings),
        ],
        metaPatch,
      );

      const stepFromCompletion = Math.round((completionPct / 100) * 5);

      const payload: Record<string, unknown> = {
        first_name: firstName.trim() || null,
        last_name: lastName.trim() || null,
        headline: headline.trim() || null,
        tagline: (praticien ? bio : tagline).trim().slice(0, 160) || null,
        languages,
        approach_points: approachPoints
          .map((item) => ({ title: item.title.trim().slice(0, 80), line: item.line.trim().slice(0, 160) }))
          .filter((item) => item.title && item.line)
          .slice(0, 3),
        bio: bio.trim() || null,
        bio_long: bioLong.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        photo_url: avatarUrl.trim() || null,
        linkedin_url: linkedinUrl.trim() || null,
        website_url: websiteUrl.trim() || null,
        daily_rate: dailyRate.trim() ? Number(dailyRate) : null,
        specialties: nextSpecialties,
        formats_supported: formats,
        regions: geographicZones,
        references: refsWithMeta,
        registration_step: stepFromCompletion,
      };

      let { error } = await supabase.from("experts").update(payload).eq("id", ctxExpert.id);
      if (error && isMissingColumnError(error)) {
        const fallback = { ...payload };
        delete fallback.bio_long;
        delete fallback.website_url;
        delete fallback.daily_rate;
        delete fallback.tagline;
        delete fallback.languages;
        delete fallback.approach_points;
        ({ error } = await supabase.from("experts").update(fallback).eq("id", ctxExpert.id));
      }
      if (error) throw error;
      if (syncPublic && (careListing || praticien)) {
        const synced = await syncCareProfileFromExpertAccount({
          published: carePublished,
          tagline: (praticien ? bio : careTagline).replace(/\s+/g, " ").trim().slice(0, 140),
          approach: praticien ? bio.trim() : careApproach,
          city: careCity,
          address: careAddress,
          publics: carePublics,
          careDomains,
          cancellationHours: Number(careNotice) || 24,
          paymentMethods: payments,
        });
        if (synced && "ok" in synced && synced.ok === false && "error" in synced && synced.error) {
          throw new Error(synced.error);
        }
        const parcours = await syncCareParcours({ experiences, trainings });
        if (!parcours.ok) throw new Error(parcours.message);
      }
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 2000);
    } catch (err) {
      setSaveState("idle");
      const message =
        err && typeof err === "object" && "message" in err && String((err as { message?: string }).message).trim()
          ? String((err as { message: string }).message)
          : "Impossible d'enregistrer les modifications.";
      toast.error(message);
    }
  }, [
    audiences,
    avatarUrl,
    bio,
    bioLong,
    completionPct,
    ctxExpert.id,
    dailyRate,
    domains,
    firstName,
    formats,
    geographicZones,
    headline,
    tagline,
    approachPoints,
    languages,
    lastName,
    linkedinUrl,
    primaryDomain,
    experiences,
    trainings,
    praticien,
    specialties,
    supabase,
    websiteUrl,
    yearsExperience,
    availabilities,
    legalName,
    siret,
    legalAddress,
    legalPhone,
    legalEmail,
    vatLiable,
    careListing,
    carePublished,
    careTagline,
    careApproach,
    careCity,
    careAddress,
    carePublics,
    careDomains,
    careNotice,
    carePayments,
  ]);

  const scheduleAutosave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persistProfile({ syncPublic: false });
    }, 1200);
  }, [persistProfile]);

  const handleSave = async () => {
    setSaving(true);
    await persistProfile({ syncPublic: true });
    setSaving(false);
    toast.success("Profil mis à jour.");
  };

  const skipAutosave = useRef(true);
  useEffect(() => {
    if (loading || !autosaveEnabled.current) return;
    if (skipAutosave.current) {
      skipAutosave.current = false;
      return;
    }
    scheduleAutosave();
  }, [
    loading,
    firstName,
    lastName,
    headline,
    tagline,
    approachPoints,
    avatarUrl,
    linkedinUrl,
    websiteUrl,
    dailyRate,
    bio,
    bioLong,
    domains,
    primaryDomain,
    specialties,
    formats,
    audiences,
    geographicZones,
    languages,
    availabilities,
    yearsExperience,
    experiences,
    trainings,
    legalName,
    siret,
    legalAddress,
    legalPhone,
    legalEmail,
    vatLiable,
    carePublished,
    careTagline,
    careApproach,
    careCity,
    careAddress,
    carePublics,
    careDomains,
    careNotice,
    carePayments,
    scheduleAutosave,
  ]);

  const TagPicker = ({
    options,
    selected,
    onChange,
    labels,
  }: {
    options: readonly string[];
    selected: string[];
    onChange: (next: string[]) => void;
    labels?: Record<string, string>;
  }) => (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(toggleInList(selected, opt))}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition",
              active
                ? "border-[#635BFF]/30 bg-[#635BFF]/10 text-[#A9AEFF]"
                : "border-white/10 bg-white/[0.05] text-white/60 hover:border-[#635BFF]/20",
            )}
          >
            {labels?.[opt] ?? opt}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070b1f] text-white">
      <main className="min-h-screen">
        <div className="mx-auto max-w-5xl px-6 py-10 pb-24">
          <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A9AEFF]">Mon profil</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight">{name}</h1>
              <p className="mt-2 text-sm text-white/55">Retrouvez et complétez les informations de votre candidature.</p>
              <a href="#experiences" className="mt-3 inline-flex text-sm font-semibold text-[#A9AEFF] hover:underline">
                Aller aux expériences →
              </a>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center justify-center rounded-2xl bg-[#635BFF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#8D93FF] disabled:opacity-60"
            >
              {saving || saveState === "saving"
                ? "Enregistrement…"
                : saveState === "saved"
                  ? "Enregistré"
                  : "Enregistrer"}
            </button>
          </header>

          {loading ? (
            <div className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-10 text-center text-sm text-white/50">
              Chargement…
            </div>
          ) : (
            <div className="space-y-6">
              <section className="overflow-hidden rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 shadow-sm">
                <div className="h-28 bg-[linear-gradient(135deg,rgba(99,91,255,0.18),rgba(5,5,5,0.04))]" />
                <div className="relative px-6 pb-6 sm:px-8">
                  <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex items-end gap-4">
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-[#635BFF]/10 shadow-md">
                        {avatarUrl ? (
                          <Image src={avatarUrl} alt={name} fill className="object-cover" sizes="96px" unoptimized />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-[#A9AEFF]">
                            {(firstName[0] ?? "E").toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="pb-1">
                        <h2 className="text-2xl font-semibold tracking-tight">{name}</h2>
                        <p className="mt-1 text-sm text-white/60">{headline || "Ajoutez votre accroche professionnelle"}</p>
                      </div>
                    </div>
                    <p className="text-xs text-white/40">Sauvegarde automatique activée</p>
                  </div>
                </div>
              </section>
              <section className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Statut</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-[#635BFF]/20 bg-[#635BFF]/8 px-3 py-1 text-xs font-medium text-[#A9AEFF]">
                    {expertReviewStatusLabel(reviewStatus)}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/55">
                    {isActive ? "Profil actif" : "Profil inactif"}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/55">
                    {edgeCertificationLabel({
                      wants_certification: wantsCertification,
                      certification_status: certificationStatus,
                      is_certified_beyond: certified,
                    })}
                  </span>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-white/45">
                    <span>Complétion du profil</span>
                    <span className="text-[#A9AEFF]">{completionPct}%</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[#050505]/6">
                    <div className="h-full rounded-full bg-[#635BFF]" style={{ width: `${completionPct}%` }} />
                  </div>
                </div>
              </section>

              {praticien ? (
              <section id="presentation" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Présentation</h2>
                <p className="mt-1 text-xs text-white/45">Texte unique visible sur votre page de présentation.</p>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={8}
                  placeholder="Présentez votre parcours, votre approche et ce que vous proposez."
                  className="mt-5 w-full resize-none rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                />
              </section>
              ) : null}

              <section id="identite" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Identité</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div id="photo" className="sm:col-span-2 flex scroll-mt-28 items-center gap-4">
                    <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-[#635BFF]/15 bg-[#635BFF]/5">
                      {avatarUrl ? (
                        <Image src={avatarUrl} alt={name} fill className="object-cover" sizes="80px" unoptimized />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-[#A9AEFF]">
                          {(firstName[0] ?? "E").toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-2">
                      <ExpertFileUpload
                        folder="expert-photos"
                        label={avatarUrl ? "Changer la photo" : "Téléverser une photo"}
                        onUploaded={setAvatarUrl}
                      />
                      <p className="text-xs text-white/45">JPEG, PNG ou WebP. Portrait de face, fond simple.</p>
                    </div>
                  </div>
                  <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Prénom" className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70" />
                  <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Nom" className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70" />
                  <input value={email} readOnly className="sm:col-span-2 rounded-2xl border border-white/[0.07] bg-white/[0.04] px-4 py-3 text-sm text-white/55" />
                  <input id="titre" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Titre (ex. Formateur en IA)" className="sm:col-span-2 scroll-mt-28 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70" />
                  <input value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="LinkedIn (URL)" className="sm:col-span-2 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70" />
                  <input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="Site internet / portfolio" className="sm:col-span-2 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70" />
                </div>
              </section>

              <section id="experiences" className="rounded-[28px] border border-[#7C83FF]/35 bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-lg font-semibold">Expériences professionnelles</h2>
                <p className="mt-1 text-sm text-white/55">
                  Comme sur LinkedIn : poste, entreprise, logo, dates et missions. Visible sur votre {praticien ? "page de présentation" : "fiche publique"}.
                </p>
                <div className="mt-5 space-y-4">
                  {experiences.map((row, index) => (
                    <div key={`exp-${index}`} className="space-y-3 rounded-2xl border border-white/10 p-4">
                      <div className="flex items-center gap-3">
                        {row.logoUrl ? (
                          <span className="h-12 w-12 rounded-xl bg-white bg-cover bg-center" style={{ backgroundImage: `url(${row.logoUrl})` }} />
                        ) : (
                          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-xs font-bold text-white/50">
                            Logo
                          </span>
                        )}
                        <ExpertFileUpload
                          folder="expert-logos"
                          label={row.logoUrl ? "Changer le logo" : "Téléverser le logo"}
                          onUploaded={(url) =>
                            setExperiences((prev) => prev.map((item, j) => (j === index ? { ...item, logoUrl: url } : item)))
                          }
                        />
                      </div>
                      <input
                        value={row.role}
                        onChange={(event) =>
                          setExperiences((prev) => prev.map((item, j) => (j === index ? { ...item, role: event.target.value } : item)))
                        }
                        placeholder="Poste (ex. Formateur IA, Responsable pédagogique)"
                        className="w-full rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <input
                        value={row.company}
                        onChange={(event) =>
                          setExperiences((prev) => prev.map((item, j) => (j === index ? { ...item, company: event.target.value } : item)))
                        }
                        placeholder="Entreprise"
                        className="w-full rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="text-xs text-white/45">
                          Début
                          <input
                            type="month"
                            value={row.start}
                            onChange={(event) =>
                              setExperiences((prev) => prev.map((item, j) => (j === index ? { ...item, start: event.target.value } : item)))
                            }
                            className="mt-1 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-white outline-none"
                          />
                        </label>
                        <label className="text-xs text-white/45">
                          Fin
                          <input
                            type="month"
                            value={row.end}
                            disabled={row.current}
                            onChange={(event) =>
                              setExperiences((prev) => prev.map((item, j) => (j === index ? { ...item, end: event.target.value } : item)))
                            }
                            className="mt-1 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-white outline-none disabled:opacity-40"
                          />
                        </label>
                      </div>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={row.current}
                          onChange={(event) =>
                            setExperiences((prev) =>
                              prev.map((item, j) => (j === index ? { ...item, current: event.target.checked, end: event.target.checked ? "" : item.end } : item)),
                            )
                          }
                        />
                        Poste actuel
                      </label>
                      <textarea
                        value={row.missions}
                        onChange={(event) =>
                          setExperiences((prev) => prev.map((item, j) => (j === index ? { ...item, missions: event.target.value } : item)))
                        }
                        rows={3}
                        placeholder="Missions : ce que vous y avez réellement fait"
                        className="w-full resize-none rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <button
                        type="button"
                        className="text-left text-sm text-[#FF4B4B]"
                        onClick={() => setExperiences((prev) => prev.filter((_, j) => j !== index))}
                      >
                        Retirer
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setExperiences((prev) => [...prev, emptyExperience()])}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#A9AEFF]"
                  >
                    <Plus className="h-4 w-4" /> Ajouter une expérience
                  </button>
                </div>
              </section>

              <section id="diplomes" className="rounded-[28px] border border-[#7C83FF]/35 bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-lg font-semibold">Mes diplômes et attestations</h2>
                <p className="mt-1 text-sm text-white/55">
                  Visibles sur votre {praticien ? "page de présentation" : "fiche publique"}.
                </p>
                <div className="mt-5 space-y-4">
                  {trainings.map((row, index) => (
                    <div key={`train-${index}`} className="space-y-3 rounded-2xl border border-white/10 p-4">
                      <div className="flex items-center gap-3">
                        {row.logoUrl ? (
                          <span className="h-12 w-12 rounded-xl bg-white bg-cover bg-center" style={{ backgroundImage: `url(${row.logoUrl})` }} />
                        ) : (
                          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-xs font-bold text-white/50">
                            Logo
                          </span>
                        )}
                        <ExpertFileUpload
                          folder="expert-logos"
                          label={row.logoUrl ? "Changer le logo" : "Téléverser le logo"}
                          onUploaded={(url) =>
                            setTrainings((prev) => prev.map((item, j) => (j === index ? { ...item, logoUrl: url } : item)))
                          }
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-[7rem_1fr_1fr]">
                      <input
                        value={row.year}
                        onChange={(event) =>
                          setTrainings((prev) => prev.map((item, j) => (j === index ? { ...item, year: event.target.value } : item)))
                        }
                        placeholder="Année"
                        className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <input
                        value={row.title}
                        onChange={(event) =>
                          setTrainings((prev) => prev.map((item, j) => (j === index ? { ...item, title: event.target.value } : item)))
                        }
                        placeholder="Diplôme ou attestation"
                        className="sm:col-span-2 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <input
                        value={row.organization}
                        onChange={(event) =>
                          setTrainings((prev) => prev.map((item, j) => (j === index ? { ...item, organization: event.target.value } : item)))
                        }
                        placeholder="Établissement"
                        className="sm:col-span-3 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      </div>
                      <button
                        type="button"
                        className="text-left text-sm text-[#FF4B4B]"
                        onClick={() => setTrainings((prev) => prev.filter((_, j) => j !== index))}
                      >
                        Retirer
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setTrainings((prev) => [...prev, emptyTraining()])}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#A9AEFF]"
                  >
                    <Plus className="h-4 w-4" /> Ajouter un diplôme ou une attestation
                  </button>
                </div>
              </section>

              {careListing || praticien ? (
              <>
              {praticien ? (
              <section id="paiements" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Paiements acceptés</h2>
                <p className="mt-1 text-xs text-white/45">Visible sur votre page de présentation. Choisissez ce que vous acceptez au cabinet.</p>
                <div className="mt-5">
                  <TagPicker
                    options={CARE_PAYMENT_OPTIONS.map((item) => item.id)}
                    selected={carePayments}
                    onChange={setCarePayments}
                    labels={CARE_PAYMENT_LABELS}
                  />
                </div>
              </section>
              ) : null}
              <section id="entreprise" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <span id="facturation" className="sr-only" />
                <h2 className="text-sm font-semibold">Mon entreprise</h2>
                <p className="mt-1 text-xs text-white/45">
                  Ces mentions apparaissent sur les factures Byound Care envoyées à vos clients.
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="sm:col-span-2 text-xs text-white/45">
                    Nom de l&apos;entreprise
                    <input
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                      placeholder="Raison sociale ou nom de l'auto-entreprise"
                      className="mt-1 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-white outline-none focus:border-[#7C83FF]/70"
                    />
                  </label>
                  <label className="text-xs text-white/45">
                    Numéro SIRET
                    <input
                      value={siret}
                      onChange={(e) => setSiret(e.target.value)}
                      placeholder="14 chiffres"
                      inputMode="numeric"
                      className="mt-1 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-white outline-none focus:border-[#7C83FF]/70"
                    />
                  </label>
                  <label className="text-xs text-white/45">
                    Numéro de téléphone
                    <input
                      value={legalPhone}
                      onChange={(e) => setLegalPhone(e.target.value)}
                      placeholder="01 23 45 67 89"
                      type="tel"
                      className="mt-1 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-white outline-none focus:border-[#7C83FF]/70"
                    />
                  </label>
                  <label className="sm:col-span-2 text-xs text-white/45">
                    Adresse e-mail
                    <input
                      value={legalEmail}
                      onChange={(e) => setLegalEmail(e.target.value)}
                      placeholder="contact@entreprise.fr"
                      type="email"
                      className="mt-1 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-white outline-none focus:border-[#7C83FF]/70"
                    />
                  </label>
                  <label className="sm:col-span-2 text-xs text-white/45">
                    Adresse postale
                    <textarea
                      value={legalAddress}
                      onChange={(e) => setLegalAddress(e.target.value)}
                      placeholder="Numéro, rue, code postal, ville"
                      rows={3}
                      className="mt-1 w-full resize-none rounded-2xl border border-white/10 px-4 py-3 text-sm text-white outline-none focus:border-[#7C83FF]/70"
                    />
                  </label>
                  <fieldset className="sm:col-span-2 space-y-2">
                    <legend className="text-xs text-white/45">Assujetti à la TVA</legend>
                    <label className="flex items-start gap-3 rounded-2xl border border-white/10 px-4 py-3 text-sm">
                      <input
                        type="radio"
                        name="vat-liable"
                        checked={vatLiable}
                        onChange={() => setVatLiable(true)}
                        className="mt-1 h-4 w-4 accent-[#FF4B4B]"
                      />
                      <span>
                        Oui — TVA 20 %
                        <span className="mt-1 block text-xs text-white/45">Les montants de facture sont TTC, avec le détail HT / TVA 20 %.</span>
                      </span>
                    </label>
                    <label className="flex items-start gap-3 rounded-2xl border border-white/10 px-4 py-3 text-sm">
                      <input
                        type="radio"
                        name="vat-liable"
                        checked={!vatLiable}
                        onChange={() => setVatLiable(false)}
                        className="mt-1 h-4 w-4 accent-[#FF4B4B]"
                      />
                      <span>
                        Non — auto-entrepreneur
                        <span className="mt-1 block text-xs text-white/45">
                          Mention légale : TVA non applicable, article 293 B du CGI.
                        </span>
                      </span>
                    </label>
                  </fieldset>
                </div>
              </section>
              {!praticien ? (
              <section className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Missions de formation</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/60">
                  Distinct du Care : les formations Byound sont facturées au nom de Byound. Vos honoraires de formateur sont versés par Byound.
                </p>
              </section>
              ) : null}
              </>
              ) : (
              <section className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Facturation formation</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/60">
                  Les missions de formation sont facturées au nom de Byound. Vous n’émettez pas de facture client :
                  Byound encaisse, puis vous verse vos honoraires de formateur.
                </p>
              </section>
              )}

              {!praticien ? (
              <section id="tarif" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Tarif journalier</h2>
                <p className="mt-1 text-xs text-white/45">Montant en euros pour une journée. Il reste privé et n&apos;apparaît pas sur le profil public.</p>
                <label className="mt-5 block text-xs font-medium text-white/70">
                  Tarif journalier (€)
                  <input
                    value={dailyRate}
                    onChange={(e) => setDailyRate(e.target.value)}
                    inputMode="decimal"
                    placeholder="Ex. 650"
                    className="mt-2 w-full max-w-xs rounded-2xl border border-white/15 bg-[#1E2130] px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#7C83FF]"
                  />
                </label>
              </section>
              ) : null}

              {praticien ? null : (
              <section id="accroche" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Phrase d’accroche</h2>
                <p className="mt-1 text-xs text-white/45">Visible sur votre page publique. 160 caractères maximum. Distinct du titre.</p>
                <textarea
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value.slice(0, 160))}
                  rows={3}
                  placeholder="Une phrase claire sur ce que vous apportez aux équipes."
                  className="mt-5 w-full resize-none rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                />
                <p className="mt-2 text-xs text-white/40">{tagline.length}/160</p>
              </section>
              )}

              <section id="specialites" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Spécialités</h2>
                <p className="mt-1 text-xs text-white/45">
                  {praticien
                    ? "Vos spécialités précises (TDAH, HPI, anxiété…). Les domaines Care (famille, émotions…) se règlent plus bas, pour l’annuaire."
                    : "Domaines et spécialités issus de votre inscription."}
                </p>
                <div className="mt-5 space-y-5">
                  {praticien ? null : (
                  <>
                  <div>
                    <p className="text-xs font-medium text-white/45">Domaine principal</p>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={primaryDomain}
                        onChange={(e) => setPrimaryDomain(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          e.preventDefault();
                          const label = primaryDomain.replace(/\s+/g, " ").trim();
                          if (label.length < 2) return;
                          setDomains((current) => (current.includes(label) ? current : [...current, label]));
                          setSpecialties((current) => (current.includes(label) ? current : [...current, label]));
                        }}
                        placeholder="Ex. Psychologie, psychopédagogie…"
                        className="min-w-0 flex-1 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <button
                        type="button"
                        className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070b1f]"
                        onClick={() => {
                          const label = primaryDomain.replace(/\s+/g, " ").trim();
                          if (label.length < 2) return;
                          setDomains((current) => (current.includes(label) ? current : [...current, label]));
                          setSpecialties((current) => (current.includes(label) ? current : [...current, label]));
                        }}
                      >
                        Ajouter
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-white/40">Entrée ou Ajouter pour l’enregistrer parmi vos domaines.</p>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-medium text-white/45">Domaines</p>
                    <TagPicker options={domains.length ? domains : ["—"]} selected={domains} onChange={setDomains} />
                    <div className="mt-3 flex gap-2">
                      <input
                        value={customDomainDraft}
                        onChange={(e) => setCustomDomainDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          e.preventDefault();
                          const label = customDomainDraft.replace(/\s+/g, " ").trim();
                          if (label.length < 2) return;
                          setDomains((current) => (current.includes(label) ? current : [...current, label]));
                          setCustomDomainDraft("");
                        }}
                        placeholder="Ajouter un domaine"
                        className="min-w-0 flex-1 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <button
                        type="button"
                        className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070b1f]"
                        onClick={() => {
                          const label = customDomainDraft.replace(/\s+/g, " ").trim();
                          if (label.length < 2) return;
                          setDomains((current) => (current.includes(label) ? current : [...current, label]));
                          setCustomDomainDraft("");
                        }}
                      >
                        Ajouter
                      </button>
                    </div>
                  </div>
                  </>
                  )}
                  <div>
                    <p className="mb-2 text-xs font-medium text-white/45">Spécialités</p>
                    <p className="mb-2 text-[11px] text-white/40">
                      {praticien ? "Compétences précises, visibles sur votre fiche." : "Suggestions à l’inscription, plus vos compétences libres."}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {specialties.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSpecialties((current) => current.filter((item) => item !== s))}
                          className="rounded-full border border-[#635BFF]/15 bg-[#635BFF]/8 px-3 py-1 text-xs text-[#A9AEFF]"
                        >
                          {s} ×
                        </button>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <input
                        value={customSkill}
                        onChange={(e) => setCustomSkill(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          e.preventDefault();
                          const label = customSkill.replace(/\s+/g, " ").trim();
                          if (label.length < 2) return;
                          setSpecialties((current) => (current.includes(label) ? current : [...current, label]));
                          setCustomSkill("");
                        }}
                        placeholder="Ajouter une compétence"
                        className="min-w-0 flex-1 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <button
                        type="button"
                        className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070b1f]"
                        onClick={() => {
                          const label = customSkill.replace(/\s+/g, " ").trim();
                          if (label.length < 2) return;
                          setSpecialties((current) => (current.includes(label) ? current : [...current, label]));
                          setCustomSkill("");
                        }}
                      >
                        Ajouter
                      </button>
                    </div>
                  </div>
                  <div id="formats" className="scroll-mt-28">
                    <p className="mb-2 text-xs font-medium text-white/45">Formats d&apos;intervention</p>
                    <TagPicker options={EXPERT_INTERVENTION_FORMATS} selected={formats} onChange={setFormats} />
                  </div>
                  <div>
                    <p className="mb-2 flex items-center gap-1 text-xs font-medium text-white/45">
                      <Users className="h-3.5 w-3.5" /> Publics accompagnés
                    </p>
                    <TagPicker options={EXPERT_AUDIENCES} selected={audiences} onChange={setAudiences} />
                  </div>
                </div>
              </section>

              <section id="zone" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Zone & modalités</h2>
                <div className="mt-5 space-y-5">
                  <div id="regions" className="scroll-mt-28">
                    <p className="mb-2 flex items-center gap-1 text-xs font-medium text-white/45">
                      <MapPin className="h-3.5 w-3.5" /> Zones géographiques
                    </p>
                    <TagPicker options={EXPERT_GEOGRAPHIC_ZONES} selected={geographicZones} onChange={setGeographicZones} />
                  </div>
                  <div>
                    <p className="mb-2 flex items-center gap-1 text-xs font-medium text-white/45">
                      <Globe className="h-3.5 w-3.5" /> Langues
                    </p>
                    <TagPicker options={EXPERT_LANGUAGE_OPTIONS} selected={languages} onChange={setLanguages} />
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-medium text-white/45">Disponibilités</p>
                    <TagPicker options={EXPERT_AVAILABILITY_OPTIONS} selected={availabilities} onChange={setAvailabilities} />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-white/45">Années d&apos;expérience</p>
                    <select
                      value={yearsExperience}
                      onChange={(e) => setYearsExperience(e.target.value)}
                      className="mt-2 w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                    >
                      <option value="">—</option>
                      {EXPERT_EXPERIENCE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {careListing ? (
                <section id="byound-care" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                  <h2 className="text-sm font-semibold">Byound Care</h2>
                  <p className="mt-1 text-xs text-white/45">
                    Score d&apos;optimisation {careGauge.percent} %. Ces points rendent la page de présentation plus facile à choisir. Aucun n&apos;empêche de la publier.
                  </p>
                  <ul className="mt-3 grid gap-1 text-xs text-white/70">
                    {careGauge.checks.map((item) => (
                      <li key={item.id}>{item.ok ? "✓" : "·"} {item.label}</li>
                    ))}
                  </ul>
                  <CarePhotoField expertId={ctxExpert.id} value={avatarUrl || null} onChange={setAvatarUrl} />
                  <label className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-white/10 px-4 py-3 text-sm">
                    Publier mon profil
                    <input
                      type="checkbox"
                      checked={carePublished}
                      onChange={(e) => setCarePublished(e.target.checked)}
                      className="h-4 w-4 accent-[#FF4B4B]"
                    />
                  </label>
                  {careListing.slug ? (
                    <p className="mt-2 text-xs text-white/45">
                      Page de présentation :{" "}
                      <a className="font-semibold text-[#A9AEFF]" href={`/care/praticiens/${careListing.slug}`}>
                        /care/praticiens/{careListing.slug}
                      </a>
                    </p>
                  ) : null}
                  <div className="mt-5 grid gap-4">
                    {praticien ? null : (
                    <>
                    <input
                      value={careTagline}
                      onChange={(e) => setCareTagline(e.target.value)}
                      placeholder="Accroche courte (une phrase)"
                      className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                    />
                    <textarea
                      value={careApproach}
                      onChange={(e) => setCareApproach(e.target.value)}
                      rows={4}
                      placeholder="Décrivez ce que vous faites et votre approche"
                      className="w-full resize-none rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                    />
                    </>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <input
                        value={careCity}
                        onChange={(e) => setCareCity(e.target.value)}
                        placeholder="Ville"
                        className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <input
                        value={careAddress}
                        onChange={(e) => setCareAddress(e.target.value)}
                        placeholder="Adresse du cabinet (optionnel)"
                        className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-medium text-white/45">
                        {praticien
                          ? "Domaines Care — familles de motifs pour l’annuaire (émotions, famille, attention…). Distinct des spécialités."
                          : "Domaines Care — le sujet principal proposé à la réservation"}
                      </p>
                      <TagPicker
                        options={[...CARE_DOMAINS.map((item) => item.id), ...careDomains.filter((item) => !isCareDomain(item))]}
                        selected={careDomains}
                        onChange={setCareDomains}
                        labels={{
                          ...Object.fromEntries(CARE_DOMAINS.map((item) => [item.id, item.label])),
                          ...Object.fromEntries(careDomains.filter((item) => !isCareDomain(item)).map((item) => [item, item])),
                        }}
                      />
                      <div className="mt-3 flex gap-2">
                        <input
                          value={customCareDomain}
                          onChange={(e) => setCustomCareDomain(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key !== "Enter") return;
                            e.preventDefault();
                            const label = customCareDomain.replace(/\s+/g, " ").trim();
                            if (label.length < 2) return;
                            setCareDomains((current) => (current.includes(label) ? current : [...current, label]));
                            setCustomCareDomain("");
                          }}
                          placeholder="Ajouter un domaine (ce que vous faites)"
                          className="min-w-0 flex-1 rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                        />
                        <button
                          type="button"
                          className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#070b1f]"
                          onClick={() => {
                            const label = customCareDomain.replace(/\s+/g, " ").trim();
                            if (label.length < 2) return;
                            setCareDomains((current) => (current.includes(label) ? current : [...current, label]));
                            setCustomCareDomain("");
                          }}
                        >
                          Ajouter
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-white/40">Les puces restent, vous pouvez aussi écrire vos propres domaines.</p>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-medium text-white/45">Publics Care</p>
                      <TagPicker options={[...CARE_PUBLICS]} selected={carePublics} onChange={setCarePublics} />
                    </div>
                    {praticien ? null : (
                    <div>
                      <p className="mb-2 text-xs font-medium text-white/45">Paiement</p>
                      <TagPicker options={CARE_PAYMENT_OPTIONS.map((item) => item.id)} selected={carePayments} onChange={setCarePayments} labels={CARE_PAYMENT_LABELS} />
                    </div>
                    )}
                    <label className="text-xs font-medium text-white/45">
                      Annulation gratuite (heures)
                      <input
                        value={careNotice}
                        onChange={(e) => setCareNotice(e.target.value)}
                        inputMode="numeric"
                        className="mt-2 w-full max-w-xs rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                    </label>
                  </div>
                </section>
              ) : null}

              {praticien ? null : (
              <section id="approche" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">3 points forts de votre approche</h2>
                <p className="mt-1 text-xs text-white/45">Optionnel. Titre court + une ligne. Maximum 3.</p>
                <div className="mt-5 space-y-4">
                  {approachPoints.map((item, index) => (
                    <div key={index} className="grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)]">
                      <input
                        value={item.title}
                        onChange={(e) =>
                          setApproachPoints((prev) =>
                            prev.map((point, i) => (i === index ? { ...point, title: e.target.value.slice(0, 80) } : point)),
                          )
                        }
                        placeholder={`Point ${index + 1}`}
                        className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                      <input
                        value={item.line}
                        onChange={(e) =>
                          setApproachPoints((prev) =>
                            prev.map((point, i) => (i === index ? { ...point, line: e.target.value.slice(0, 160) } : point)),
                          )
                        }
                        placeholder="Une phrase concrète"
                        className="rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                      />
                    </div>
                  ))}
                </div>
              </section>
              )}

              {praticien ? null : (
              <section id="presentation" className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm sm:p-8">
                <h2 className="text-sm font-semibold">Présentation</h2>
                <div className="mt-5 space-y-4">
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={4}
                    placeholder="Bio courte"
                    className="w-full resize-none rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                  />
                  <textarea
                    value={bioLong}
                    onChange={(e) => setBioLong(e.target.value)}
                    rows={6}
                    placeholder="Approche pédagogique, expériences…"
                    className="w-full resize-none rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#7C83FF]/70"
                  />
                </div>
              </section>
              )}

              {wantsCertification ? (
                <section className="rounded-[28px] border border-[#635BFF]/15 bg-[#635BFF]/6 p-6">
                  <div className="flex items-start gap-3">
                    <Award className="h-5 w-5 text-[#A9AEFF]" aria-hidden />
                    <div>
                      <p className="text-sm font-semibold">Demande Byound Certified enregistrée</p>
                      <p className="mt-1 text-sm text-white/55">Votre dossier sera examiné après validation de votre profil.</p>
                    </div>
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
