import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Manrope } from "next/font/google";
import { CareLink } from "@/components/care/care-host";
import { CareProfileBook } from "@/components/care/care-profile-book";
import { formatCarePrice } from "@/lib/care/care.config";
import { carePlaceLine, carePriceLine } from "@/lib/care/publication";
import {
  CARE_LANGUAGE_LABELS,
  careDomainLabel,
  formatCareDuration,
  formatCareFormats,
  hasCarePublicText,
  loadCareProfileBySlug,
  loadPublishedCareProfile,
  loadPublishedCareSlugs,
} from "@/lib/care/profile";
import { careAbsoluteUrl } from "@/lib/care/host";
import { carePageMetadata } from "@/lib/care/seo";
import { personInitials } from "@/lib/care/person-name";
import { getSession } from "@/lib/auth/session";
import { isUserSuperAdmin } from "@/lib/auth/super-admin";
import { resolveCareExpertId } from "@/lib/expert/care-auth";

const manrope = Manrope({ subsets: ["latin"], display: "swap" });

export const revalidate = 0;
export const dynamic = "force-dynamic";
export const dynamicParams = true;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const slugs = await loadPublishedCareSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const profile = await loadPublishedCareProfile(slug);
  if (!profile) return { title: "Praticien", robots: { index: false, follow: false } };
  const place = profile.city || (profile.offers_visio ? "en visio" : "");
  const title = [profile.display_name, profile.title, place].filter(Boolean).join(" · ");
  return carePageMetadata({
    title,
    description: hasCarePublicText(profile.tagline) ? profile.tagline : profile.title,
    internalPath: `/care/praticiens/${profile.slug}`,
    image: profile.avatar_url,
  });
}

export default async function CarePraticienPage({ params }: Params) {
  const { slug } = await params;
  const session = await getSession();
  const actingId = session?.id ? await resolveCareExpertId(session.id, session.email) : null;
  const staff = session?.id ? await isUserSuperAdmin(session.id) : false;
  let profile = await loadPublishedCareProfile(slug);
  let draftPreview = false;
  if (!profile) {
    profile = await loadCareProfileBySlug(slug, { viewerId: actingId, staff });
    if (!profile) notFound();
    draftPreview = profile.published !== true;
  }
  const visibleServices = profile.services.filter((item) => item.active !== false && hasCarePublicText(item.name));
  const bookServices = visibleServices.length ? visibleServices : profile.services.filter((item) => item.active !== false);
  const price = carePriceLine(profile.services);
  const place = carePlaceLine(profile);
  const firstName = profile.display_name.split(" ")[0] || profile.display_name;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: profile.display_name,
        jobTitle: hasCarePublicText(profile.title) ? profile.title : undefined,
        description: hasCarePublicText(profile.tagline) ? profile.tagline : undefined,
        image: profile.avatar_url || undefined,
        address: profile.city ? { "@type": "PostalAddress", addressLocality: profile.city, addressCountry: "FR" } : undefined,
        url: careAbsoluteUrl(`/care/praticiens/${profile.slug}`),
      },
      {
        "@type": "ProfessionalService",
        name: "Byound Care",
        provider: { "@type": "Person", name: profile.display_name },
        areaServed: profile.city || "France",
        url: careAbsoluteUrl(`/care/praticiens/${profile.slug}`),
      },
    ],
  };

  return (
    <div className={`${manrope.className} cf-page cf-profile`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="care-wrap">
        <CareLink href="/care/praticiens" className="cf-back">
          ‹ Tous les praticiens
        </CareLink>
        {draftPreview ? (
          <p className="cf-place-note">Aperçu : cette page n’est pas encore publiée. Les visiteurs ne la voient pas.</p>
        ) : null}
        <div className="cf-profile-grid">
          <div>
            <header className="cf-hero">
              <div className="cf-portrait">
                {profile.avatar_url ? (
                  <Image src={profile.avatar_url} alt={`Photo de ${profile.display_name}`} fill sizes="168px" className="cf-photo-img" />
                ) : (
                  <span>{personInitials(firstName, profile.display_name.split(" ").slice(1).join(" "))}</span>
                )}
                {profile.badges.length ? <i aria-hidden>✓</i> : null}
              </div>
              <div>
                <h1>{profile.display_name}</h1>
                <p>
                  {[profile.title, profile.city || (profile.offers_visio ? "Visio" : "")].filter(hasCarePublicText).join(" · ")}
                </p>
                <div className="cf-hero-pills">
                  {profile.badges.length ? <span>✓ Certifié Byound</span> : null}
                  {profile.offers_cabinet ? <span>Cabinet</span> : null}
                  {profile.offers_visio ? <span>Visio</span> : null}
                </div>
              </div>
              <div className="cf-hero-stats">
                <p>
                  <strong>{price.main}</strong>
                  <span>{price.hint}</span>
                </p>
                <p>
                  <strong>{place.main}</strong>
                  <span>{place.hint}</span>
                </p>
                <p>
                  <strong>{profile.badges.length}</strong>
                  <span>Open Badges</span>
                </p>
              </div>
            </header>
            <nav className="cf-anchors" aria-label="Sections">
              <a href="#a-propos">Présentation</a>
              <a href="#prestations">Prestations</a>
              <a href="#experience">Expérience</a>
              <a href="#diplomes">Diplômes</a>
              <a href="#infos">Infos pratiques</a>
            </nav>
            <section id="a-propos" className="cf-block">
              <h2>Présentation</h2>
              {hasCarePublicText(profile.bio) ? <p>{profile.bio}</p> : null}
              {hasCarePublicText(profile.approach) && profile.approach.trim() !== profile.bio.trim() ? (
                <p>{profile.approach}</p>
              ) : null}
              <div className="cf-pills">
                {profile.domains.map((id) => (
                  <span key={id} className="cf-pill">
                    {careDomainLabel(id)}
                  </span>
                ))}
                {(profile.extra_domains ?? []).map((label) => (
                  <span key={label} className="cf-pill">
                    {label}
                  </span>
                ))}
              </div>
            </section>
            <section id="prestations" className="cf-block">
              <h2>Prestations</h2>
              <ul className="cf-services">
                {visibleServices.map((service) => (
                  <li key={service.id}>
                    <span aria-hidden>{service.name.slice(0, 1)}</span>
                    <div>
                      <strong>{service.name}</strong>
                      <p>
                        {formatCareDuration(service.duration_min)} · {formatCareFormats(service.formats)}
                      </p>
                      {hasCarePublicText(service.description) ? <p>{service.description}</p> : null}
                    </div>
                    <em>{formatCarePrice(service.price_cents)}</em>
                    <a href={`#reserver`}>Choisir</a>
                  </li>
                ))}
              </ul>
            </section>
            <section id="badges" className="cf-block">
              <h2>Open Badges</h2>
              {profile.badges.length ? (
                <ul className="cf-badges">
                  {profile.badges.map((badge) => (
                    <li key={badge.badge_id}>
                      {badge.image_url ? <Image src={badge.image_url} alt="" width={56} height={56} /> : <span>OB</span>}
                      <div>
                        <strong>{badge.name}</strong>
                        <p>Délivré par Byound · vérifiable</p>
                        {hasCarePublicText(badge.verification_url) ? (
                          <a href={badge.verification_url}>Vérifier le badge</a>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Aucun Open Badge pour le moment.</p>
              )}
            </section>
            <section id="experience" className="cf-block">
              <h2>Expérience</h2>
              {profile.experiences.filter((item) => hasCarePublicText(item.role) || hasCarePublicText(item.organization)).length ? (
              <ol className="cf-timeline">
                {profile.experiences.filter((item) => hasCarePublicText(item.role) || hasCarePublicText(item.organization)).map((item) => (
                  <li key={item.id} className={item.logo_url ? "cf-timeline-org" : undefined}>
                    {item.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.logo_url} alt="" className="cf-org-logo" />
                    ) : null}
                    <div>
                      <strong>{item.role || item.organization}</strong>
                      <p>{[item.period_label, item.organization].filter(hasCarePublicText).join(" · ")}</p>
                      {hasCarePublicText(item.description) ? <p>{item.description}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
              ) : (
                <p>Expérience à renseigner.</p>
              )}
            </section>
            <section id="diplomes" className="cf-block">
              <h2>Diplômes et attestations</h2>
              {profile.trainings.filter((item) => hasCarePublicText(item.title)).length ? (
              <ol className="cf-timeline">
                {profile.trainings.filter((item) => hasCarePublicText(item.title)).map((item) => (
                  <li key={item.id} className={item.logo_url ? "cf-timeline-org" : undefined}>
                    {item.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.logo_url} alt="" className="cf-org-logo" />
                    ) : null}
                    <div>
                      <strong>{item.title}</strong>
                      <p>{[item.year, item.organization].filter(hasCarePublicText).join(" · ")}</p>
                    </div>
                  </li>
                ))}
              </ol>
              ) : (
                <p>Diplômes et attestations à renseigner.</p>
              )}
            </section>
            <section id="infos" className="cf-block">
              <h2>Infos pratiques</h2>
              <p>{[profile.offers_cabinet ? "Cabinet" : null, profile.offers_visio ? "Visio" : null].filter(Boolean).join(" · ")}</p>
              {profile.city ? <p>{profile.city}</p> : null}
              <p className="cf-place-note">{place.main === "Visio" ? "En visio uniquement. Aucune adresse n'est affichée." : `Cabinet à ${profile.city ?? place.main}. L'adresse exacte est envoyée après la réservation.`}</p>
              {profile.languages.length ? <p>{profile.languages.map((code) => CARE_LANGUAGE_LABELS[code] ?? code).join(" · ")}</p> : null}
              {profile.payment_methods.length ? (
                <p>
                  Paiement :{" "}
                  {profile.payment_methods
                    .map((method) => (method === "card" ? "Carte" : method === "cheque" ? "Chèque" : method === "cash" ? "Espèce" : method))
                    .join(" · ")}
                </p>
              ) : null}
            </section>
          </div>
          <CareProfileBook
            slug={profile.slug}
            expertId={profile.expert_id}
            firstName={firstName}
            fullName={profile.display_name}
            services={bookServices}
            cancellationHours={profile.cancellation_hours}
            city={profile.city}
          />
        </div>
      </div>
      <a className="cf-mobile-bar" href="#reserver">
        Réserver · {price.main}
      </a>
    </div>
  );
}
