import Link from "next/link";
import { Check, Cpu, Lightbulb, Megaphone, Sparkles } from "lucide-react";
import { PublicExpertCta } from "@/components/expert/public-expert-cta";
import { PublicShareBar } from "@/components/expert/public-share-bar";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { publicExpertFieldLabel } from "@/lib/expert/public-expert-gate";
import type { MonthAvailability } from "@/lib/expert/public-availability";
import type { PublicExpertProfile } from "@/lib/expert/public-expert-page";
import { formatExperienceDates } from "@/lib/expert/expert-experiences";
import { firstSentence, stripMarkdownCopy } from "@/lib/expert/plain-copy";
import { groupSpecialties } from "@/lib/expert/public-specialties";

const BAR: Record<string, { width: string; color: string }> = {
  disponible: { width: "92%", color: "#3DDC97" },
  quelques_jours: { width: "58%", color: "#F0C14A" },
  tres_peu: { width: "28%", color: "#7C9CFF" },
  complet: { width: "10%", color: "#5B6178" },
};

const DOMAIN_STYLE = [
  { card: "from-[#2A2158] to-[#1A1638]", icon: "bg-[#7C83FF]", Icon: Sparkles },
  { card: "from-[#3A1A32] to-[#241018]", icon: "bg-[#E07A9A]", Icon: Megaphone },
  { card: "from-[#152848] to-[#101828]", icon: "bg-[#6EA8FF]", Icon: Cpu },
  { card: "from-[#16332A] to-[#102018]", icon: "bg-[#3DDC97]", Icon: Lightbulb },
];

function displayName(firstName: string, lastName: string, fallback: string) {
  const last =
    lastName && lastName === lastName.toUpperCase() && lastName.length > 1
      ? lastName.charAt(0) + lastName.slice(1).toLowerCase()
      : lastName;
  return [firstName, last].filter(Boolean).join(" ") || fallback;
}

function languageLabel(value: string) {
  const lower = value.toLowerCase();
  if (lower.startsWith("fr")) return { flag: "🇫🇷", label: "Français" };
  if (lower.startsWith("en") || lower.includes("anglais")) return { flag: "🇬🇧", label: "Anglais" };
  if (lower.startsWith("es") || lower.includes("espagnol")) return { flag: "🇪🇸", label: value };
  if (lower.startsWith("de") || lower.includes("allemand")) return { flag: "🇩🇪", label: value };
  if (lower.startsWith("it") || lower.includes("italien")) return { flag: "🇮🇹", label: value };
  return { flag: "", label: value };
}

function formatRating(value: number) {
  return value.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function PublicExpertPageView({
  profile,
  initials,
  months,
}: {
  profile: PublicExpertProfile;
  initials: string;
  months: MonthAvailability[] | null;
}) {
  const domains = groupSpecialties(profile.specialties);
  const slug = profile.publicSlug || profile.id;
  const name = displayName(profile.firstName, profile.lastName, profile.name);
  const availabilityMonths = months?.length ? months : null;
  const nextOpen = availabilityMonths?.find((item) => item.level !== "complet");
  const stats = [
    profile.yearsExperience
      ? { value: profile.yearsExperience.replace(/\s*d[’']expérience.*/i, ""), label: "d’expérience en formation" }
      : null,
    profile.stats.sessions ? { value: String(profile.stats.sessions), label: "sessions animées" } : null,
    profile.stats.rating
      ? { value: `${formatRating(profile.stats.rating)}/5`, label: "satisfaction des participants" }
      : null,
    profile.stats.openBadges
      ? { value: String(profile.stats.openBadges), label: "Open Badges délivrés" }
      : null,
  ].filter(Boolean) as Array<{ value: string; label: string }>;

  return (
    <div className="bg-[#070C1C] text-[#F4F5F7]">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        {profile.published ? null : (
          <div className="mb-6 rounded-[24px] bg-[#3A1418] px-5 py-4 text-sm text-[#FFB4B8]">
            <p className="font-extrabold">Votre page n’est pas encore publique : voici ce qu’il manque</p>
            {profile.missing.length ? (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {profile.missing.map((field) => (
                  <li key={field}>{publicExpertFieldLabel(field)}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2">En attente de validation Byound.</p>
            )}
            <Link href="/dashboard/expert/profile" className="mt-3 inline-block font-extrabold underline">
              Compléter mon profil
            </Link>
          </div>
        )}

        <section className="overflow-hidden rounded-[36px] bg-[linear-gradient(118deg,#5B4DFF_0%,#7A5CFF_38%,#C46B9A_72%,#E8896A_100%)] p-5 sm:p-7">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              {profile.photoUrl ? (
                <span
                  className="h-[132px] w-[132px] shrink-0 rounded-[28px] bg-cover bg-center shadow-[0_12px_30px_rgba(0,0,0,0.25)]"
                  style={{ backgroundImage: `url(${profile.photoUrl})` }}
                />
              ) : (
                <span className="flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-[28px] bg-[linear-gradient(160deg,#FF8A7A,#FF5B7A)] text-[42px] font-extrabold tracking-[-0.06em] text-white shadow-[0_12px_30px_rgba(0,0,0,0.25)]">
                  {initials}
                </span>
              )}
              <div className="min-w-0 pt-1">
                <h1 className="text-[40px] font-extrabold leading-none tracking-[-0.05em] sm:text-[48px]">{name}</h1>
                {profile.headline ? (
                  <p className="mt-3 text-base font-semibold text-white/90">{profile.headline}</p>
                ) : null}
                {profile.tagline ? (
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">{profile.tagline}</p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  {profile.verified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#2DBE7A] px-3 py-1 text-xs font-extrabold text-[#04140C]">
                      <Check className="h-3.5 w-3.5" /> Expert vérifié Byound
                    </span>
                  ) : null}
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold ${
                      profile.certified
                        ? "bg-[#2DBE7A] text-[#04140C]"
                        : "bg-[#3A1418]/80 text-[#FFC4C4]"
                    }`}
                  >
                    Byound Certified
                  </span>
                  {nextOpen ? (
                    <span className="rounded-full bg-white/18 px-3 py-1 text-xs font-extrabold text-white backdrop-blur">
                      Disponible dès {nextOpen.label}
                    </span>
                  ) : null}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {profile.regions.length ? (
                    <span className="rounded-full bg-[#0B1024]/35 px-3 py-1 text-xs font-semibold text-white">
                      {profile.regions.join(" · ")}
                    </span>
                  ) : null}
                  {profile.formats.length ? (
                    <span className="rounded-full bg-[#0B1024]/35 px-3 py-1 text-xs font-semibold text-white">
                      {profile.formats.join(" · ")}
                    </span>
                  ) : null}
                </div>
                {profile.languages.length ? (
                  <p className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-white/90">
                    {profile.languages.map((item) => {
                      const lang = languageLabel(item);
                      return (
                        <span key={item}>
                          {lang.flag ? `${lang.flag} ` : null}
                          {lang.label}
                        </span>
                      );
                    })}
                  </p>
                ) : null}
                {profile.published ? (
                  <PublicShareBar url={`${BYOUND_PUBLIC_ORIGIN}/experts/${slug}`} label="Partager" />
                ) : null}
              </div>
            </div>
            <PublicExpertCta slug={slug} firstName={profile.firstName} formations={profile.formations} />
          </div>
        </section>

        {stats.length ? (
          <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((item) => (
              <div key={item.label} className="rounded-[24px] bg-[#12182E] px-5 py-4">
                <p className="text-[28px] font-extrabold tracking-[-0.04em]">{item.value}</p>
                <p className="mt-1 text-xs text-[#9AA3BD]">{item.label}</p>
              </div>
            ))}
          </section>
        ) : null}

        <div
          className={`mt-4 grid gap-4 ${
            (profile.bio || profile.approachPoints.length) && availabilityMonths
              ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]"
              : ""
          }`}
        >
          {profile.bio || profile.approachPoints.length ? (
            <section className="rounded-[28px] bg-[#12182E] p-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8B93B3]">À propos</p>
              <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">Son approche</h2>
              {profile.bio ? <p className="mt-3 text-sm leading-relaxed text-[#D5DBEE]">{stripMarkdownCopy(profile.bio)}</p> : null}
              {profile.approachPoints.length ? (
                <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                  {profile.approachPoints.map((item) => (
                    <li key={item.title} className="rounded-2xl bg-[#1A2140] px-4 py-3">
                      <p className="text-sm font-extrabold">{item.title}</p>
                      <p className="mt-1 text-sm text-[#9AA3BD]">{item.line}</p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}

          {availabilityMonths ? (
            <section className="rounded-[28px] bg-[#12182E] p-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8B93B3]">Disponibilités</p>
              <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">Ses disponibilités</h2>
              <p className="mt-2 text-sm text-[#9AA3BD]">
                Mises à jour depuis son agenda. Byound confirme les dates avec vous.
              </p>
              <ul className="mt-5 space-y-3">
                {availabilityMonths.map((month) => {
                  const bar = BAR[month.level] ?? BAR.complet;
                  return (
                    <li key={`${month.year}-${month.month}`}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize font-semibold">{month.label}</span>
                        <span className="text-[#9AA3BD]">{month.levelLabel}</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-[#1A2140]">
                        <div className="h-2 rounded-full" style={{ width: bar.width, background: bar.color }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <a
                href="#demande"
                className="mt-5 inline-flex text-sm font-extrabold text-[#A9AEFF] hover:underline"
              >
                Demander une date →
              </a>
            </section>
          ) : null}
        </div>

        {profile.experiences.length ? (
          <section className="mt-4 rounded-[28px] bg-[#12182E] p-6">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8B93B3]">Parcours</p>
            <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">Ses expériences</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {profile.experiences.map((item) => (
                <li key={`${item.company}-${item.start}`} className="flex gap-4 rounded-2xl bg-[#1A2140] p-4">
                  {item.logoUrl ? (
                    <span className="h-12 w-12 shrink-0 rounded-xl bg-white bg-cover bg-center" style={{ backgroundImage: `url(${item.logoUrl})` }} />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-xs font-bold text-white/50">
                      {item.company.slice(0, 2).toUpperCase() || "EX"}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold">{item.role || item.company}</p>
                    {item.role && item.company ? <p className="mt-0.5 text-sm text-[#D5DBEE]">{item.company}</p> : null}
                    {formatExperienceDates(item) ? (
                      <p className="mt-1 text-xs text-[#9AA3BD]">{formatExperienceDates(item)}</p>
                    ) : null}
                    {item.missions ? <p className="mt-2 text-sm leading-relaxed text-[#D5DBEE]">{item.missions}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {profile.formations.length || profile.reviews.length ? (
          <div
            className={`mt-4 grid gap-4 ${
              profile.formations.length && profile.reviews.length
                ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]"
                : ""
            }`}
          >
            {profile.formations.length ? (
              <section className="rounded-[28px] bg-[#12182E] p-6">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8B93B3]">Formations</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">
                  Ce que {profile.firstName || "cet expert"} peut animer pour vous
                </h2>
                <p className="mt-2 text-sm text-[#9AA3BD]">Tarifs indicatifs · intra-entreprise</p>
                <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                  {profile.formations.slice(0, 6).map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href || "#demande"}
                        className="group relative block min-h-[240px] overflow-hidden rounded-2xl bg-[#1A2140] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9AEFF]"
                      >
                        <span
                          className="absolute inset-0 bg-cover bg-center transition duration-300 group-hover:scale-[1.03]"
                          style={{
                            backgroundImage: item.coverUrl ? `url(${item.coverUrl})` : undefined,
                            backgroundColor: "#2A2158",
                          }}
                        />
                        {item.coverUrl ? (
                          <span className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4 opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                            <span className="text-base font-extrabold leading-snug text-white">{item.title}</span>
                            {item.tagline || firstSentence(item.summary) ? (
                              <span className="mt-1 line-clamp-2 text-sm text-white/80">
                                {item.tagline || firstSentence(item.summary)}
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="relative flex min-h-[240px] flex-col justify-end p-4">
                            <span className="text-base font-extrabold leading-snug text-white">{item.title}</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {profile.reviews.length ? (
              <section className="rounded-[28px] bg-[#12182E] p-6">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8B93B3]">Avis</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">Ce qu’en disent les participants</h2>
                {profile.stats.rating ? (
                  <p className="mt-1 text-sm text-[#F2CF6B]">{"★".repeat(Math.round(profile.stats.rating))}</p>
                ) : null}
                <ul className="mt-4 space-y-4">
                  {profile.reviews.slice(0, 3).map((review) => (
                    <li key={review.id}>
                      <p className="text-sm leading-relaxed text-[#D5DBEE]">« {review.body} »</p>
                      <p className="mt-2 text-xs text-[#9AA3BD]">
                        {[review.client, review.mission].filter(Boolean).join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : null}

        {domains.length ? (
          <section className="mt-4 rounded-[28px] bg-[#12182E] p-6">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8B93B3]">Expertises</p>
            <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">Ses domaines</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {domains.map((group, index) => {
                const tone = DOMAIN_STYLE[index % DOMAIN_STYLE.length];
                const Icon = tone.Icon;
                return (
                  <article
                    key={group.domain}
                    className={`rounded-[24px] bg-gradient-to-br ${tone.card} p-4`}
                  >
                    <span className={`inline-flex h-9 w-9 items-center justify-center rounded-2xl ${tone.icon} text-[#070C1C]`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <p className="mt-3 text-sm font-extrabold">{group.domain}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#C9D0E8]">{group.items.join(" · ")}</p>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {profile.catalog.length ? (
          <section className="mt-4 rounded-[28px] bg-[#12182E] p-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8B93B3]">Catalogue</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">Dans le même domaine, au catalogue Byound</h2>
              </div>
              <Link href="/formations" className="text-sm font-extrabold text-[#A9AEFF] hover:underline">
                Voir le catalogue →
              </Link>
            </div>
            <ul className="mt-5 grid gap-3 sm:grid-cols-3">
              {profile.catalog.slice(0, 3).map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="block rounded-2xl bg-[#1A2140] px-4 py-4 hover:bg-[#222A4C]">
                    <p className="text-sm font-extrabold">{item.title}</p>
                    <p className="mt-1 text-xs text-[#9AA3BD]">{[item.duration, item.format].filter(Boolean).join(" · ")}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="mt-8 text-center text-xs text-[#6C7593]">
          Les interventions sont contractualisées et facturées par Byound. Vous n’êtes pas mis en relation directe avec
          l’expert.
        </p>
      </div>
    </div>
  );
}
