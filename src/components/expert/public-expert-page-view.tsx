import Link from "next/link";
import { EdgePremiumFixedHeader } from "@/components/edge-site/premium/edge-premium-fixed-header";
import { PublicExpertRequestForm } from "@/components/expert/public-expert-request-form";
import { publicExpertFieldLabel } from "@/lib/expert/public-expert-gate";
import type { MonthAvailability } from "@/lib/expert/public-availability";
import type { PublicExpertProfile } from "@/lib/expert/public-expert-page";
import { groupSpecialties } from "@/lib/expert/public-specialties";

const LEVEL_CLASS: Record<string, string> = {
  disponible: "bg-[#DDF6EA] text-[#0C6B45]",
  quelques_jours: "bg-[#F6E7C8] text-[#7A5410]",
  tres_peu: "bg-[#FDE4E4] text-[#9B2C2C]",
  complet: "bg-[#E8EAEF] text-[#3A3F4D]",
};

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
  return (
    <main className="min-h-screen bg-[#07080B] text-[#F4F5F7]">
      <EdgePremiumFixedHeader overlayNav={false} />
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-28 sm:px-6">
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
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <article className="rounded-[32px] bg-[#12141A] p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                {profile.photoUrl ? (
                  <span
                    className="h-28 w-28 shrink-0 rounded-[24px] bg-cover bg-center"
                    style={{ backgroundImage: `url(${profile.photoUrl})` }}
                  />
                ) : (
                  <span className="flex h-28 w-28 shrink-0 items-center justify-center rounded-[24px] bg-[#FF4B4B] text-2xl font-extrabold text-[#04140C]">
                    {initials}
                  </span>
                )}
                <div>
                  <h1 className="text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">{profile.name}</h1>
                  {profile.headline ? <p className="mt-2 text-[#B5BAC6]">{profile.headline}</p> : null}
                  {profile.tagline ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#DADDE4]">{profile.tagline}</p> : null}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {profile.verified ? (
                      <span className="rounded-full bg-[#1E2130] px-3 py-1 text-sm font-bold">✓ Profil vérifié par Byound</span>
                    ) : null}
                    {profile.certified ? (
                      <span className="rounded-full bg-[#36301A] px-3 py-1 text-sm font-bold text-[#F2CF6B]">Byound Certified</span>
                    ) : null}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#B5BAC6]">
                    {profile.yearsExperience ? <span>{profile.yearsExperience} d’expérience</span> : null}
                    {profile.stats.sessions ? <span>{profile.stats.sessions} interventions</span> : null}
                    {profile.stats.rating ? <span>Note {String(profile.stats.rating).replace(".", ",")} / 5</span> : null}
                    {profile.languages.length ? <span>{profile.languages.join(" · ")}</span> : null}
                    {profile.regions.length ? <span>{profile.regions.join(" · ")}</span> : null}
                  </div>
                </div>
              </div>
            </article>

            {profile.bio || profile.approachPoints.length ? (
              <section className="rounded-[28px] bg-[#12141A] p-6">
                <h2 className="text-lg font-extrabold">Son approche</h2>
                {profile.bio ? <p className="mt-3 text-sm leading-relaxed text-[#DADDE4]">{profile.bio}</p> : null}
                {profile.approachPoints.length ? (
                  <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                    {profile.approachPoints.map((item) => (
                      <li key={item.title} className="rounded-2xl bg-[#1E2130] px-4 py-3">
                        <p className="text-sm font-extrabold">{item.title}</p>
                        <p className="mt-1 text-sm text-[#B5BAC6]">{item.line}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}

            {profile.formations.length ? (
              <section className="rounded-[28px] bg-[#12141A] p-6">
                <h2 className="text-lg font-extrabold">Ce que {profile.firstName || "cet expert"} peut animer pour vous</h2>
                <ul className="mt-4 space-y-3">
                  {profile.formations.map((item) => (
                    <li key={item.id} className="rounded-2xl bg-[#1E2130] px-4 py-3">
                      <p className="text-sm font-extrabold">{item.title}</p>
                      {item.summary ? <p className="mt-1 text-sm text-[#B5BAC6]">{item.summary}</p> : null}
                      <p className="mt-2 text-xs text-[#9096A3]">
                        {[item.durationLabel, item.formats.join(" · "), item.audience, item.priceLabel].filter(Boolean).join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {domains.length ? (
              <section className="rounded-[28px] bg-[#12141A] p-6">
                <h2 className="text-lg font-extrabold">Ses domaines</h2>
                <div className="mt-4 space-y-4">
                  {domains.map((group) => (
                    <div key={group.domain}>
                      <p className="text-sm font-bold text-[#DADDE4]">{group.domain}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <span key={item} className="rounded-full bg-[#1E2130] px-3 py-1 text-sm font-semibold">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {profile.formats.length ? <p className="mt-4 text-sm text-[#B5BAC6]">Formats : {profile.formats.join(" · ")}</p> : null}
              </section>
            ) : null}

            {months?.length ? (
              <section className="rounded-[28px] bg-[#12141A] p-6">
                <h2 className="text-lg font-extrabold">Disponibilités</h2>
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {months.map((month) => (
                    <li key={`${month.year}-${month.month}`} className="rounded-2xl bg-[#1E2130] px-3 py-3">
                      <p className="text-sm font-extrabold capitalize">{month.label}</p>
                      <p className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${LEVEL_CLASS[month.level]}`}>
                        {month.levelLabel}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {profile.reviews.length ? (
              <section className="rounded-[28px] bg-[#12141A] p-6">
                <h2 className="text-lg font-extrabold">Avis</h2>
                <ul className="mt-4 space-y-3">
                  {profile.reviews.map((review) => (
                    <li key={review.id} className="rounded-2xl bg-[#1E2130] px-4 py-3">
                      <p className="text-sm font-extrabold">
                        {review.client} · {review.rating}/5
                      </p>
                      {review.mission ? <p className="mt-1 text-xs text-[#9096A3]">{review.mission}</p> : null}
                      <p className="mt-2 text-sm text-[#DADDE4]">{review.body}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {profile.catalog.length ? (
              <section className="rounded-[28px] bg-[#12141A] p-6">
                <h2 className="text-lg font-extrabold">Formations du catalogue Byound</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {profile.catalog.map((item) => (
                    <li key={item.id}>
                      <Link href={item.href} className="block rounded-2xl bg-[#1E2130] px-4 py-3 hover:bg-[#262A3A]">
                        <p className="text-sm font-extrabold">{item.title}</p>
                        <p className="mt-1 text-xs text-[#9096A3]">{[item.duration, item.format].filter(Boolean).join(" · ")}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <section className="rounded-[28px] bg-[#F4F5F7] p-6 text-[#07080B]">
              <h2 className="text-lg font-extrabold">Faire intervenir {profile.firstName || "cet expert"}</h2>
              <p className="mt-2 text-sm text-[#3A3F4D]">Une formation pour vos équipes, adaptée à vos enjeux.</p>
              <div className="mt-4">
                <PublicExpertRequestForm slug={slug} firstName={profile.firstName} formations={profile.formations} />
              </div>
              <ul className="mt-4 space-y-1 text-sm text-[#3A3F4D]">
                <li>Réponse sous 48 h</li>
                <li>Devis et facture établis par Byound</li>
                <li>Finançable par votre OPCO</li>
              </ul>
            </section>
            <p className="text-xs text-[#9096A3]">Les interventions sont contractualisées et facturées par Byound. Vous n’êtes pas mis en relation directe avec l’expert.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
