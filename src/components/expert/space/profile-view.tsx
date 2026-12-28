"use client";

import { useState } from "react";
import { CalendarDays, ChevronRight, Globe, Pencil, Share2, Star } from "lucide-react";
import { toast } from "sonner";

import {
  ExpertPageFrame,
  ExpertPageHeader,
  ExpertPrimaryButton,
  HeroCard,
  SegmentBar,
  StatusPill,
} from "@/components/expert/expert-ui";
import type { CareListingSettings } from "@/lib/care/listing-settings";
import { CARE_PUBLIC_ORIGIN } from "@/lib/care/host";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import type { ExpertProfileModel } from "@/lib/expert/space-server";
import { formatExperienceDates } from "@/lib/expert/expert-experiences";
import { formatEuros } from "@/lib/expert/space-model";
import { linkedinShareHref } from "@/lib/expert/public-share-meta";
import { ExpertReviewRequestForm } from "@/components/expert/expert-review-request-form";

const SECTION_HASH: Record<string, string> = {
  titre: "titre",
  photo: "photo",
  specialites: "specialites",
  formats: "formats",
  regions: "regions",
  tarif: "tarif",
  bio: "presentation",
  experiences: "experiences",
  diplomes: "diplomes",
};

function editSectionHref(editBase: string, id: string) {
  const hash = SECTION_HASH[id] ?? id;
  return `${editBase}#${hash}`;
}

function stars(rating: number) {
  return "★★★★★".slice(0, Math.max(0, Math.min(5, Math.round(rating))));
}

export function ProfileView({
  profile,
  careListing = null,
  editHref = "/dashboard/expert/profile?edit=1",
  variant = "expert",
}: {
  profile: ExpertProfileModel;
  careListing?: CareListingSettings | null;
  editHref?: string;
  variant?: "expert" | "praticien";
}) {
  const praticien = variant === "praticien";
  const [copied, setCopied] = useState(false);
  const filled = profile.sections.filter((section) => section.filled).length;
  const average = profile.reviews.length
    ? profile.reviews.reduce((sum, review) => sum + review.rating, 0) / profile.reviews.length
    : null;
  const publicPath = praticien
    ? careListing?.slug
      ? `/care/praticiens/${careListing.slug}`
      : "/dashboard/praticien/profil?edit=1"
    : `/experts/${profile.publicSlug || profile.id}`;
  const publicUrl = praticien && careListing?.slug
    ? `${CARE_PUBLIC_ORIGIN}/praticiens/${careListing.slug}`
    : praticien
      ? publicPath
      : `${BYOUND_PUBLIC_ORIGIN}${publicPath}`;
  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <ExpertPageFrame>
      <ExpertPageHeader
        title="Mon profil"
        subtitle={praticien
          ? "Page de présentation Byound Care : ce que voient les patients pour réserver."
          : "Ce que voient les entreprises et l'école quand elles vous cherchent"}
        action={<ExpertPrimaryButton href={editHref}>Modifier mon profil</ExpertPrimaryButton>}
      />
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <HeroCard>
          <div className="flex items-center gap-4">
            {profile.photoUrl ? (
              <span className="h-[88px] w-[88px] rounded-full bg-cover bg-center" style={{ backgroundImage: `url(${profile.photoUrl})` }} />
            ) : (
              <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#7C83FF] text-2xl font-extrabold text-[#070b1f]">
                {initials}
              </span>
            )}
            <div>
              <h2 className="text-[34px] font-extrabold leading-none tracking-[-0.04em]">{profile.name}</h2>
              <p className="mt-2 text-sm text-[#B5BAC6]">
                {[profile.headline, profile.regions.join(", ")].filter(Boolean).join(" · ") || "Titre et régions à renseigner"}
              </p>
              {profile.certified ? <span className="mt-3 inline-flex"><StatusPill tone="gold">★ Byound Certified</StatusPill></span> : null}
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              [average ? average.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—", average ? `sur ${profile.reviews.length} avis` : "pas encore d'avis"],
              [String(profile.missionsDone), "missions réalisées"],
              [String(profile.regions.length), "régions couvertes"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-[20px] bg-[#1E2130] px-4 py-3">
                <p className="text-[28px] font-extrabold tracking-[-0.04em]">{value}</p>
                <p className="text-xs text-[#9096A3]">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-4">
            <Round href={publicPath} icon={Globe} label={praticien ? "Présentation" : "Profil public"} tone="green" />
            <Round href={editHref} icon={Pencil} label="Modifier" />
            <Round href={linkedinShareHref(publicUrl)} icon={Share2} label="LinkedIn" />
            <Round
              icon={Share2}
              label={copied ? "Copié" : "Copier le lien"}
              onClick={() => {
                void navigator.clipboard.writeText(publicUrl).then(() => {
                  setCopied(true);
                  toast.success("Lien copié");
                });
              }}
            />
            <Round href={praticien ? "/dashboard/praticien/agenda" : "/dashboard/expert/agenda"} icon={CalendarDays} label="Disponibilités" />
          </div>
          {careListing ? (
            <div className="mt-6 rounded-[20px] bg-[#1E2130] px-4 py-4">
              <p className="text-sm font-extrabold">Byound Care</p>
              <p className="mt-1 text-sm text-[#9096A3]">
                {careListing.published ? "Visible sur votre page de présentation" : "Page de présentation non publiée"}
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                {careListing.slug ? (
                  <a
                    className="text-sm font-extrabold text-[#7C83FF]"
                    href={`/care/praticiens/${careListing.slug}`}
                  >
                    Voir la page de présentation
                  </a>
                ) : (
                  <a className="text-sm font-extrabold text-[#7C83FF]" href={editHref}>
                    Créer la page de présentation
                  </a>
                )}
                <a className="text-sm font-extrabold text-[#7C83FF]" href={`${editHref}#byound-care`}>
                  Modifier
                </a>
              </div>
            </div>
          ) : null}
          <span className="sr-only">{publicUrl}</span>
        </HeroCard>
        <div className="space-y-4">
          <section className="rounded-[28px] bg-[#12141A] p-5">
            <p className="text-sm font-extrabold">Profil complété</p>
            <p className="mt-2 text-[40px] font-extrabold leading-none tracking-[-0.04em]">
              {filled} <span className="text-[22px] text-[#9096A3]">/ {profile.sections.length}</span>
            </p>
            <p className="mt-1 text-sm text-[#9096A3]">sections</p>
            <div className="mt-4">
              <SegmentBar total={profile.sections.length} filled={filled} />
            </div>
          </section>
          {profile.sections.filter((section) => !section.filled).map((section) => (
            <a key={section.id} href={editSectionHref(editHref, section.id)} className="block rounded-[24px] bg-[#1A2150] px-4 py-4 text-sm font-extrabold text-[#A9AEFF]">
              + {section.missing}
            </a>
          ))}
        </div>
      </div>
      <section className="mt-4 rounded-[28px] bg-[#12141A] p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">Expériences professionnelles</h2>
            <p className="mt-1 text-sm text-[#9096A3]">
              Poste, entreprise, dates et missions — visibles sur votre {praticien ? "page de présentation" : "fiche publique"}.
            </p>
          </div>
          <a href={`${editHref}#experiences`} className="text-sm font-extrabold text-[#7C83FF]">
            {profile.experiences.length ? "Modifier" : "Ajouter"}
          </a>
        </div>
        {profile.experiences.length ? (
          <ul className="mt-4 space-y-3">
            {profile.experiences.map((item, index) => (
              <li key={`${item.company}-${item.role}-${index}`} className="flex gap-3 rounded-[20px] bg-[#1E2130] px-4 py-3">
                {item.logoUrl ? (
                  <span className="h-11 w-11 shrink-0 rounded-xl bg-white bg-cover bg-center" style={{ backgroundImage: `url(${item.logoUrl})` }} />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2A2158] text-[10px] font-bold text-white/60">
                    Logo
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">{item.role || item.company}</p>
                  {item.role && item.company ? <p className="text-sm text-[#B5BAC6]">{item.company}</p> : null}
                  {formatExperienceDates(item) ? <p className="mt-0.5 text-xs text-[#9096A3]">{formatExperienceDates(item)}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <a
            href={`${editHref}#experiences`}
            className="mt-4 flex min-h-[72px] items-center justify-center rounded-[20px] border border-dashed border-[#7C83FF]/40 bg-[#1A2150] px-4 text-sm font-extrabold text-[#A9AEFF]"
          >
            + Ajouter une expérience (comme sur LinkedIn)
          </a>
        )}
      </section>
      <section id="diplomes-apercu" className="mt-4 rounded-[28px] bg-[#12141A] p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">Diplômes et attestations</h2>
            <p className="mt-1 text-sm text-[#9096A3]">
              Visibles sur votre {praticien ? "page de présentation" : "fiche publique"}.
            </p>
          </div>
          <a href={`${editHref}#diplomes`} className="text-sm font-extrabold text-[#7C83FF]">
            {profile.trainings.length ? "Modifier" : "Ajouter"}
          </a>
        </div>
        {profile.trainings.length ? (
          <ul className="mt-4 space-y-3">
            {profile.trainings.map((item, index) => (
              <li key={`${item.title}-${index}`} className="flex gap-3 rounded-[20px] bg-[#1E2130] px-4 py-3">
                {item.logoUrl ? (
                  <span className="h-11 w-11 shrink-0 rounded-xl bg-white bg-cover bg-center" style={{ backgroundImage: `url(${item.logoUrl})` }} />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2A2158] text-[10px] font-bold text-white/60">
                    Logo
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#9096A3]">{[item.year, item.organization].filter(Boolean).join(" · ")}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <a
            href={`${editHref}#diplomes`}
            className="mt-4 flex min-h-[72px] items-center justify-center rounded-[20px] border border-dashed border-[#7C83FF]/40 bg-[#1A2150] px-4 text-sm font-extrabold text-[#A9AEFF]"
          >
            + Ajouter un diplôme ou une attestation
          </a>
        )}
      </section>
      {praticien ? (
      <section className="mt-4 rounded-[28px] bg-[#12141A] p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">Paiements acceptés</h2>
            <p className="mt-1 text-sm text-[#9096A3]">Carte, chèque ou espèce — ce que voient les patients.</p>
          </div>
          <a href={`${editHref}#paiements`} className="text-sm font-extrabold text-[#7C83FF]">Modifier</a>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(careListing?.paymentMethods?.length ? careListing.paymentMethods : []).map((method) => (
            <span key={method} className="rounded-full bg-[#1E2130] px-3 py-1 text-sm font-semibold">
              {method === "card" ? "Carte" : method === "cheque" ? "Chèque" : method === "cash" ? "Espèce" : method}
            </span>
          ))}
          {careListing?.paymentMethods?.length ? null : (
            <a href={`${editHref}#paiements`} className="text-sm font-bold text-[#A9AEFF]">+ Renseigner</a>
          )}
        </div>
      </section>
      ) : null}
      {careListing || praticien ? (
      <>
      <section className="mt-4 rounded-[28px] bg-[#12141A] p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">Mon entreprise</h2>
            <p className="mt-1 text-sm text-[#9096A3]">Mentions reprises sur vos factures Byound Care, émises à votre nom.</p>
          </div>
          <a href={`${editHref}#entreprise`} className="text-sm font-extrabold text-[#7C83FF]">
            {profile.legalName || profile.siret ? "Modifier" : "Renseigner"}
          </a>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[#9096A3]">Nom de l’entreprise</dt>
            <dd className="font-extrabold">{profile.legalName || "—"}</dd>
          </div>
          <div>
            <dt className="text-[#9096A3]">SIRET</dt>
            <dd className="font-extrabold">{profile.siret || "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[#9096A3]">Adresse postale</dt>
            <dd className="font-extrabold whitespace-pre-line">{profile.legalAddress || "—"}</dd>
          </div>
          <div>
            <dt className="text-[#9096A3]">Adresse e-mail</dt>
            <dd className="font-extrabold">{profile.legalEmail || "—"}</dd>
          </div>
          <div>
            <dt className="text-[#9096A3]">Numéro de téléphone</dt>
            <dd className="font-extrabold">{profile.legalPhone || "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[#9096A3]">TVA</dt>
            <dd className="font-extrabold">
              {profile.vatLiable
                ? "Assujetti — TVA 20 %"
                : "Non assujetti — TVA non applicable, article 293 B du CGI"}
            </dd>
          </div>
        </dl>
      </section>
      {!praticien ? (
      <section className="mt-4 rounded-[28px] bg-[#12141A] p-5">
        <h2 className="text-base font-extrabold">Missions de formation</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#DADDE4]">
          Distinct du Care : les formations Byound sont facturées au nom de Byound. Vos honoraires de formateur sont versés par Byound.
        </p>
      </section>
      ) : null}
      </>
      ) : (
      <section className="mt-4 rounded-[28px] bg-[#12141A] p-5">
        <h2 className="text-base font-extrabold">Facturation formation</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#DADDE4]">
          Les missions de formation sont facturées <span className="font-extrabold">au nom de Byound</span>.
          Vous n’émettez pas de facture client : Byound encaisse, puis vous verse vos honoraires de formateur.
        </p>
      </section>
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <section className="rounded-[28px] bg-[#12141A] p-5">
          <h2 className="mb-2 text-base font-extrabold">Informations du profil</h2>
          <ul className="divide-y divide-[#1E2130]">
            {profile.sections.filter((section) => section.id !== "bio" && (!praticien || section.id !== "tarif")).map((section) => (
              <li key={section.id}>
                <a href={editSectionHref(editHref, section.id)} className="flex min-h-[64px] items-center gap-3 py-3">
                  <span className="w-[150px] shrink-0 text-sm text-[#9096A3]">{section.label}</span>
                  <span className="flex min-w-0 flex-1 flex-wrap gap-2">
                    {section.values.length ? (
                      section.values.map((value) => (
                        <span key={value} className="rounded-full bg-[#1E2130] px-3 py-1 text-sm font-semibold">{value}</span>
                      ))
                    ) : (
                      <span className="text-sm font-bold text-[#A9AEFF]">+ Renseigner</span>
                    )}
                  </span>
                  <StatusPill tone={profile.visibility[section.id] === "private" ? "grey" : "green"}>
                    {profile.visibility[section.id] === "private" ? "Privé" : "Public"}
                  </StatusPill>
                  <ChevronRight className="h-4 w-4 text-[#9096A3]" />
                </a>
              </li>
            ))}
          </ul>
          {profile.dailyRate ? <p className="sr-only">{formatEuros(profile.dailyRate * 100)}</p> : null}
        </section>
        <div className="space-y-4">
        <section className="rounded-[28px] bg-[#12141A] p-5">
            <h2 className="text-base font-extrabold">Demander un avis</h2>
            <ExpertReviewRequestForm />
        </section>
        {profile.reviews.length ? (
          <section className="rounded-[28px] bg-[#12141A] p-5">
            <header className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold">Derniers avis</h2>
              <span className="text-sm font-bold text-[#F2CF6B]">★ {average?.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} · {profile.reviews.length} avis</span>
            </header>
            <ul className="space-y-4">
              {profile.reviews.map((review) => (
                <li key={review.id}>
                  <p className="text-sm font-extrabold">{review.client}</p>
                  <p className="text-sm text-[#F2CF6B]">{stars(review.rating)}</p>
                  <p className="mt-1 text-sm text-[#DADDE4]">{review.body}</p>
                  <p className="mt-1 text-xs text-[#9096A3]">
                    {review.mission} · {new Date(review.at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        </div>
      </div>
    </ExpertPageFrame>
  );
}

function Round({
  icon: Icon,
  label,
  href,
  onClick,
  tone = "dark",
}: {
  icon: typeof Star;
  label: string;
  href?: string;
  onClick?: () => void;
  tone?: "green" | "dark";
}) {
  const className = "flex w-[88px] flex-col items-center gap-2 text-xs font-semibold text-[#DADDE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9AEFF]";
  const circle = `flex h-14 w-14 items-center justify-center rounded-full ${tone === "green" ? "bg-[#7C83FF] text-[#070b1f]" : "bg-[#1E2130] text-[#F4F5F7]"}`;
  const inner = (
    <>
      <span className={circle}><Icon className="h-5 w-5" /></span>
      {label}
    </>
  );
  if (href) {
    const external = href.startsWith("http");
    return (
      <a href={href} className={className} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
        {inner}
      </a>
    );
  }
  return <button type="button" onClick={onClick} className={className}>{inner}</button>;
}
