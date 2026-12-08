import Link from "next/link";
import { notFound } from "next/navigation";

import { buildJadeReviews, buildJadeSlots } from "@/lib/expert/jade-expert-space";
import { loadPublicExpertProfile, type PublicExpertProfile } from "@/lib/expert/public-expert-page";

export const dynamic = "force-dynamic";

const BYOUND_LINKS = [
  { href: "/", label: "Accueil Byound" },
  { href: "/formateurs-experts", label: "Formateurs & experts" },
  { href: "/formations", label: "Formations" },
  { href: "/business", label: "Entreprises" },
  { href: "/contact", label: "Contact" },
];

export default async function PublicExpertPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = id === "jade-demo" ? jadePublic() : await loadPublicExpertProfile(id);
  if (!profile) notFound();
  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="min-h-screen bg-[#07080B] px-4 py-8 text-[#F4F5F7] sm:px-6 sm:py-12">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <header className="flex items-center justify-between">
            <Link href="/" className="text-sm font-extrabold">
              Byound
            </Link>
            <span className="rounded-full bg-[#3A1418] px-3 py-1 text-xs font-bold text-[#FFB4B8]">Profil expert</span>
          </header>
          <article className="rounded-[32px] bg-[#12141A] p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              {profile.photoUrl ? (
                <span
                  className="h-24 w-24 shrink-0 rounded-[24px] bg-cover bg-center"
                  style={{ backgroundImage: `url(${profile.photoUrl})` }}
                />
              ) : (
                <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[24px] bg-[#FF4B4B] text-2xl font-extrabold text-[#04140C]">
                  {initials}
                </span>
              )}
              <div>
                <h1 className="text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">{profile.name}</h1>
                <p className="mt-2 text-[#B5BAC6]">{[profile.headline, profile.regions.join(", ")].filter(Boolean).join(" · ")}</p>
                {profile.certified ? (
                  <p className="mt-4 inline-flex rounded-full bg-[#36301A] px-3 py-1 text-sm font-bold text-[#F2CF6B]">
                    ★ Byound Certified
                  </p>
                ) : null}
              </div>
            </div>
          </article>
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <p className="text-xs font-bold text-[#FFB4B8]">Présentation</p>
            <h2 className="mt-1 text-lg font-extrabold">Synthèse du profil</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#DADDE4]">{profile.bio || "Présentation à venir."}</p>
          </section>
          {profile.badges.length ? (
            <section className="rounded-[28px] bg-[#12141A] p-6">
              <h2 className="text-lg font-extrabold">Open Badges</h2>
              <ul className="mt-4 flex flex-wrap gap-3">
                {profile.badges.map((badge) => (
                  <li key={badge.id}>
                    <Link
                      href={badge.href || "/business/open-badges"}
                      className="flex items-center gap-3 rounded-2xl bg-[#1E2130] px-3 py-2"
                    >
                      {badge.imageUrl ? (
                        <span
                          className="h-10 w-10 shrink-0 rounded-xl bg-cover bg-center"
                          style={{ backgroundImage: `url(${badge.imageUrl})` }}
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#36301A] text-xs font-extrabold text-[#F2CF6B]">
                          OB
                        </span>
                      )}
                      <span className="text-sm font-extrabold">{badge.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Formations proposées</h2>
            <p className="mt-1 text-sm text-[#9096A3]">Tarifs indicatifs. La facturation est établie par Byound.</p>
            {profile.formations.length === 0 ? (
              <p className="mt-3 text-sm text-[#9096A3]">
                Aucune formation validée pour le moment. Découvrez le catalogue Byound.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {profile.formations.map((item) => (
                  <li key={item.id} className="rounded-2xl bg-[#1E2130] px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      {item.href ? (
                        <Link href={item.href} className="text-sm font-extrabold text-[#F4F5F7] hover:underline">
                          {item.title}
                        </Link>
                      ) : (
                        <p className="text-sm font-extrabold">{item.title}</p>
                      )}
                      {item.priceLabel ? (
                        <p className="text-sm font-extrabold text-[#FFB4B8]">{item.priceLabel}</p>
                      ) : null}
                    </div>
                    {item.summary ? <p className="mt-1 text-sm text-[#B5BAC6]">{item.summary}</p> : null}
                    {item.formats.length || item.audience ? (
                      <p className="mt-2 text-xs text-[#9096A3]">
                        {[item.formats.join(" · "), item.audience].filter(Boolean).join(" · ")}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/contact?expert=${encodeURIComponent(profile.id)}`}
                className="rounded-full bg-[#FF4B4B] px-4 py-2 text-sm font-extrabold text-[#04140C]"
              >
                Demander une intervention
              </Link>
              <Link href="/formations" className="rounded-full bg-[#1E2130] px-4 py-2 text-sm font-extrabold">
                Catalogue Byound
              </Link>
            </div>
          </section>
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Spécialités</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.specialties.length ? (
                profile.specialties.map((item) => (
                  <span key={item} className="rounded-full bg-[#1E2130] px-3 py-1 text-sm font-semibold">
                    {item}
                  </span>
                ))
              ) : (
                <p className="text-sm text-[#9096A3]">Aucune spécialité publiée.</p>
              )}
            </div>
            {profile.formats.length ? <p className="mt-4 text-sm text-[#B5BAC6]">Formats : {profile.formats.join(" · ")}</p> : null}
          </section>
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Avis</h2>
            {profile.reviews.length === 0 ? (
              <p className="mt-3 text-sm text-[#9096A3]">Aucun avis publié.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {profile.reviews.map((review) => (
                  <li key={review.id}>
                    <p className="text-sm font-extrabold">
                      {review.client} · {"★".repeat(Math.max(1, Math.min(5, review.rating)))}
                    </p>
                    <p className="mt-1 text-sm text-[#DADDE4]">{review.body}</p>
                    <p className="mt-1 text-xs text-[#9096A3]">{review.mission}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <aside className="space-y-6">
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Facturation Byound</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#DADDE4]">
              Vous ne payez pas l’expert. Byound établit le devis et la facture, puis rémunère l’intervenant.
            </p>
            <Link
              href={`/contact?expert=${encodeURIComponent(profile.id)}`}
              className="mt-4 inline-flex rounded-full bg-[#FF4B4B] px-4 py-2 text-sm font-extrabold text-[#04140C]"
            >
              Nous écrire
            </Link>
          </section>
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Byound</h2>
            <p className="mt-1 text-xs text-[#9096A3]">Pages utiles pour en savoir plus ou nous écrire.</p>
            <ul className="mt-4 space-y-2">
              {BYOUND_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-sm font-extrabold text-[#FFB4B8] hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Créneaux ouverts</h2>
            <p className="mt-1 text-xs text-[#9096A3]">Les créneaux indisponibles ne peuvent pas être réservés.</p>
            {profile.slots.length === 0 ? (
              <p className="mt-4 text-sm text-[#B5BAC6]">Aucun créneau ouvert pour le moment.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {profile.slots.map((slot) => (
                  <li key={slot.id} className="rounded-2xl bg-[#1E2130] px-4 py-3">
                    <p className="text-sm font-extrabold">{slot.kind === "formation" ? "Formation" : "Rendez-vous"}</p>
                    <p className="text-sm text-[#DADDE4]">
                      {new Date(slot.startsAt).toLocaleString("fr-FR", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <p className="text-xs text-[#9096A3]">{slot.location || "Visio"}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}

function jadePublic(): PublicExpertProfile {
  const now = new Date();
  return {
    id: "jade-demo",
    name: "Jade Martin",
    headline: "Experte commerciale",
    regions: ["Normandie", "Île-de-France"],
    specialties: ["Prospection", "Closing", "CRM"],
    formats: ["Visio", "Présentiel"],
    bio: "Accompagne les équipes sur la prospection et le closing.",
    photoUrl: null,
    certified: true,
    reviews: buildJadeReviews().map((review) => ({
      id: review.id,
      client: review.client,
      rating: review.rating,
      body: review.body,
      mission: review.mission,
    })),
    slots: buildJadeSlots(now)
      .filter((slot) => slot.kind !== "indisponible" && !slot.missionId && new Date(slot.startsAt).getTime() >= now.getTime())
      .slice(0, 8)
      .map((slot) => ({
        id: slot.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        kind: slot.kind,
        location: slot.location,
      })),
    formations: [
      {
        id: "jade-prospection",
        title: "Prospection commerciale",
        summary: "Méthode Byound pour ouvrir et qualifier des opportunités.",
        href: "/contact?expert=jade-demo",
        priceLabel: null,
        formats: ["Visio", "Présentiel"],
        audience: "Équipes commerciales",
      },
    ],
    badges: [{ id: "jade-certified", name: "Byound Certified", imageUrl: null, href: "/business/open-badges" }],
  };
}
