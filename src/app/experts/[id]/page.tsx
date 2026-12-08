import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { getSession } from "@/lib/auth/session";
import { publicExpertFieldLabel } from "@/lib/expert/public-expert-gate";
import { loadPublicExpertRecord, type PublicExpertProfile } from "@/lib/expert/public-expert-page";

export const dynamic = "force-dynamic";

export default async function PublicExpertPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await loadPublicExpertRecord(id);
  if (!loaded) notFound();
  if (loaded.redirectSlug) permanentRedirect(`/experts/${loaded.redirectSlug}`);

  const profile = loaded.profile;
  const session = await getSession();
  const isOwner = Boolean(session?.id && session.id === profile.id);
  const isStaff = isSuperAdminEmailAllowlisted(session?.email);
  const canPreview = isOwner || isStaff;

  if (!profile.published && !canPreview) notFound();

  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="min-h-screen bg-[#07080B] px-4 py-8 text-[#F4F5F7] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex items-center justify-between">
          <Link href="/" className="text-sm font-extrabold">
            Byound
          </Link>
          <span className="rounded-full bg-[#3A1418] px-3 py-1 text-xs font-bold text-[#FFB4B8]">Profil expert</span>
        </header>
        {profile.published ? null : (
          <div className="rounded-[24px] bg-[#3A1418] px-5 py-4 text-sm text-[#FFB4B8]">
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
        <PublicExpertBody profile={profile} initials={initials} />
      </div>
    </main>
  );
}

function PublicExpertBody({ profile, initials }: { profile: PublicExpertProfile; initials: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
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
              {profile.headline ? <p className="mt-2 text-[#B5BAC6]">{profile.headline}</p> : null}
              {profile.tagline ? <p className="mt-2 text-sm text-[#DADDE4]">{profile.tagline}</p> : null}
              {profile.verified ? (
                <p className="mt-4 inline-flex rounded-full bg-[#1E2130] px-3 py-1 text-sm font-bold">✓ Profil vérifié par Byound</p>
              ) : null}
              {profile.certified ? (
                <p className="mt-2 inline-flex rounded-full bg-[#36301A] px-3 py-1 text-sm font-bold text-[#F2CF6B]">
                  Byound Certified
                </p>
              ) : null}
            </div>
          </div>
        </article>
        {profile.bio ? (
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Son approche</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#DADDE4]">{profile.bio}</p>
          </section>
        ) : null}
        {profile.formations.length ? (
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Ce que {profile.firstName || "cet expert"} peut animer pour vous</h2>
            <ul className="mt-4 space-y-3">
              {profile.formations.map((item) => (
                <li key={item.id} className="rounded-2xl bg-[#1E2130] px-4 py-3">
                  {item.href ? (
                    <Link href={item.href} className="text-sm font-extrabold text-[#F4F5F7] hover:underline">
                      {item.title}
                    </Link>
                  ) : (
                    <p className="text-sm font-extrabold">{item.title}</p>
                  )}
                  {item.summary ? <p className="mt-1 text-sm text-[#B5BAC6]">{item.summary}</p> : null}
                  {item.formats.length || item.audience ? (
                    <p className="mt-2 text-xs text-[#9096A3]">
                      {[item.formats.join(" · "), item.audience].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {profile.specialties.length ? (
          <section className="rounded-[28px] bg-[#12141A] p-6">
            <h2 className="text-lg font-extrabold">Ses domaines</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.specialties.map((item) => (
                <span key={item} className="rounded-full bg-[#1E2130] px-3 py-1 text-sm font-semibold">
                  {item.includes(" › ") ? item.split(" › ")[1] : item}
                </span>
              ))}
            </div>
            {profile.formats.length ? <p className="mt-4 text-sm text-[#B5BAC6]">Formats : {profile.formats.join(" · ")}</p> : null}
            {profile.regions.length ? <p className="mt-1 text-sm text-[#B5BAC6]">Zone : {profile.regions.join(" · ")}</p> : null}
          </section>
        ) : null}
      </div>
      <aside className="space-y-6">
        <section className="rounded-[28px] bg-[#F4F5F7] p-6 text-[#07080B]">
          <h2 className="text-lg font-extrabold">Faire intervenir {profile.firstName || "cet expert"}</h2>
          <p className="mt-2 text-sm text-[#3A3F4D]">Une formation pour vos équipes, adaptée à vos enjeux.</p>
          <Link
            href={`/contact?expert=${encodeURIComponent(profile.publicSlug || profile.id)}`}
            className="mt-4 inline-flex rounded-full bg-[#07080B] px-4 py-2 text-sm font-extrabold text-[#F4F5F7]"
          >
            Demander une intervention
          </Link>
          <ul className="mt-4 space-y-1 text-sm text-[#3A3F4D]">
            <li>Réponse sous 48 h</li>
            <li>Devis et facture établis par Byound</li>
            <li>Finançable par votre OPCO</li>
          </ul>
        </section>
        <p className="text-xs text-[#9096A3]">Les interventions sont contractualisées et facturées par Byound.</p>
      </aside>
    </div>
  );
}
