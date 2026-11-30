import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AlternativeBtsBrochureForm } from "@/components/edge-site/ecole/alternative-bts-brochure-form";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import {
  ALTERNATIVE_BTS_COLORS,
  ALTERNATIVE_BTS_HUB,
  ALTERNATIVE_BTS_HUB_PATH,
  ALTERNATIVE_BTS_LIST,
  ALTERNATIVE_BTS_PAGES,
  alternativeBtsHubJsonLd,
  alternativeBtsInternalLinks,
  alternativeBtsJsonLd,
  type AlternativeBtsPage,
  type AlternativeBtsSlug,
  type AlternativeCompareRow,
} from "@/lib/ecole/alternative-bts";

function JsonLd({ data }: { data: unknown[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

function Breadcrumb({ items }: { items: Array<{ href?: string; label: string }> }) {
  return (
    <nav aria-label="Fil d’Ariane" className="text-[12px] text-white/40">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
            {index > 0 ? <span aria-hidden>/</span> : null}
            {item.href ? (
              <Link href={item.href} className="hover:text-white/70">
                {item.label}
              </Link>
            ) : (
              <span className="text-white/60">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function CtaButtons({
  candidaterHref,
  candidaterLabel,
  specialization,
  sourceDetail,
  accent,
}: {
  candidaterHref: string;
  candidaterLabel: string;
  specialization: AlternativeBtsPage["brochureSpecialization"];
  sourceDetail: string;
  accent: string;
}) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <Link
        href={candidaterHref}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-[#070C1C]"
      >
        {candidaterLabel}
      </Link>
      {specialization ? (
        <AlternativeBtsBrochureForm
          specialization={specialization}
          sourceDetail={sourceDetail}
          accent={accent}
        />
      ) : null}
    </div>
  );
}

function CompareTable({
  btsLabel,
  titreLabel,
  rows,
}: {
  btsLabel: string;
  titreLabel: string;
  rows: AlternativeCompareRow[];
}) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-[28px] border border-[#1C2443] md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0E1430] text-[11px] uppercase tracking-[0.16em] text-white/45">
            <tr>
              <th className="px-6 py-4 font-semibold"> </th>
              <th className="px-6 py-4 font-semibold">{btsLabel}</th>
              <th className="px-6 py-4 font-semibold">{titreLabel}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-[#1C2443]">
                <th className="px-6 py-4 font-medium text-white/50">{row.label}</th>
                <td className="px-6 py-4 text-white/80">{row.bts}</td>
                <td
                  className="px-6 py-4"
                  style={{ color: row.advantage === "titre" ? ALTERNATIVE_BTS_COLORS.advantage : "rgba(255,255,255,0.9)" }}
                >
                  {row.titre}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 md:hidden">
        {rows.map((row) => (
          <article
            key={row.label}
            className="rounded-2xl border border-[#1C2443] bg-[#0E1430] p-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
              {row.label}
            </p>
            <p className="mt-2 text-sm text-white/50">
              <span className="font-semibold text-white/70">{btsLabel} · </span>
              {row.bts}
            </p>
            <p
              className="mt-1 text-sm"
              style={{ color: row.advantage === "titre" ? ALTERNATIVE_BTS_COLORS.advantage : "rgba(255,255,255,0.9)" }}
            >
              <span className="font-semibold">{titreLabel} · </span>
              {row.titre}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}

function FaqList({ items }: { items: Array<{ question: string; answer: string }> }) {
  return (
    <div className="divide-y divide-[#1C2443] overflow-hidden rounded-[28px] border border-[#1C2443]">
      {items.map((item) => (
        <details key={item.question} className="group bg-transparent open:bg-[#0E1430]">
          <summary className="cursor-pointer list-none px-5 py-5 marker:content-none [&::-webkit-details-marker]:hidden">
            <div className="flex items-start justify-between gap-4">
              <span className="text-[15px] font-semibold text-white">{item.question}</span>
              <span className="mt-0.5 text-white/40 group-open:hidden">+</span>
              <span className="mt-0.5 hidden text-white/40 group-open:inline">−</span>
            </div>
          </summary>
          <p className="px-5 pb-5 text-sm leading-relaxed text-white/60">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

function FinalCta({
  candidaterHref,
  specialization,
  sourceDetail,
  accent,
}: {
  candidaterHref: string;
  specialization: AlternativeBtsPage["brochureSpecialization"];
  sourceDetail: string;
  accent: string;
}) {
  return (
    <section className="px-5 pb-20 sm:px-8">
      <div
        className="mx-auto flex max-w-5xl flex-col gap-6 rounded-[32px] border border-[#5B4CFF]/40 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10"
        style={{ background: "linear-gradient(100deg, #3A2B9A 0%, #1A1460 55%, #0E1430 100%)" }}
      >
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            Rentrée 2027 à Caen et au Havre
          </h2>
          <p className="mt-2 text-sm text-white/70">
            Candidature en 10 minutes. On vous aide à trouver votre entreprise.
          </p>
        </div>
        <CtaButtons
          candidaterHref={candidaterHref}
          candidaterLabel="Candidater"
          specialization={specialization}
          sourceDetail={sourceDetail}
          accent={accent}
        />
      </div>
    </section>
  );
}

export async function AlternativeBtsHubPage() {
  const hub = ALTERNATIVE_BTS_HUB;
  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      <JsonLd data={alternativeBtsHubJsonLd()} />
      <main className="bg-[#070C1C] text-white">
        <section className="mx-auto max-w-5xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
          <Breadcrumb
            items={[
              { href: "/", label: "Accueil" },
              { href: "/ecole", label: "École" },
              { label: "Alternatives au BTS" },
            ]}
          />
          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.26em] text-white/45">
            Byound School · Caen et Le Havre
          </p>
          <h1 className="mt-4 max-w-3xl text-[clamp(2.1rem,5vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
            {hub.h1}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/65">{hub.chapo}</p>
          <CtaButtons
            candidaterHref={hub.candidaterHref}
            candidaterLabel="Candidater"
            specialization={hub.brochureSpecialization}
            sourceDetail={hub.sourceDetail}
            accent={ALTERNATIVE_BTS_COLORS.ntc}
          />
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">
            Quel titre Byound pour quel BTS ?
          </h2>
          <p className="mt-3 text-sm text-white/50">Même niveau, des métiers proches, une formation plus courte et 100 % métier.</p>
          <div className="mt-8 space-y-4">
            {ALTERNATIVE_BTS_LIST.map((page) => (
              <article
                key={page.slug}
                className="flex flex-col gap-4 rounded-[24px] border border-[#1C2443] bg-[#0E1430] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="grid flex-1 gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                      Vous cherchez
                    </p>
                    <p className="mt-1 text-lg font-semibold">{page.btsShort}</p>
                    <p className="mt-1 text-sm text-white/50">{page.btsFull}</p>
                  </div>
                  <span className="hidden text-white/30 sm:block" aria-hidden>
                    →
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                      Chez Byound
                    </p>
                    <p className="mt-1 text-lg font-semibold" style={{ color: page.color }}>
                      Titre pro {page.titreShort}
                    </p>
                    <p className="mt-1 text-sm text-white/50">
                      {page.titreFull}
                      {page.duration ? ` · ${page.duration} · ministère du Travail · Bac+2` : " · ministère du Travail · Bac+2"}
                    </p>
                  </div>
                </div>
                <Link
                  href={page.path}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-white/80 hover:text-white"
                >
                  Voir l’alternative
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">
            BTS ou titre professionnel : quelle différence ?
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-white/50">
            Les deux sont reconnus par l’État et de niveau 5 (Bac+2). Ce qui change, c’est la façon d’apprendre.
          </p>
          <div className="mt-8">
            <CompareTable
              btsLabel="BTS"
              titreLabel="Titre pro Byound"
              rows={hub.hubCompareRows}
            />
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">Questions fréquentes</h2>
          <div className="mt-8">
            <FaqList items={hub.faq} />
          </div>
        </section>

        <FinalCta
          candidaterHref={hub.candidaterHref}
          specialization={hub.brochureSpecialization}
          sourceDetail={hub.sourceDetail}
          accent={ALTERNATIVE_BTS_COLORS.ntc}
        />
      </main>
    </EdgePremiumShell>
  );
}

export async function AlternativeBtsDetailPage({ slug }: { slug: AlternativeBtsSlug }) {
  const page = ALTERNATIVE_BTS_PAGES[slug];
  const links = alternativeBtsInternalLinks(slug);
  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      <JsonLd data={alternativeBtsJsonLd(page)} />
      <main className="bg-[#070C1C] text-white">
        <section className="mx-auto max-w-5xl px-5 pb-12 pt-28 sm:px-8 sm:pt-32">
          <Breadcrumb
            items={[
              { href: "/", label: "Accueil" },
              { href: "/ecole", label: "École" },
              { href: ALTERNATIVE_BTS_HUB_PATH, label: "Alternatives au BTS" },
              { label: page.btsShort },
            ]}
          />
          <div className="mt-8 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
              Alternative au {page.btsShort}
            </span>
            <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
              Titre pro · niveau 5 · Bac+2
            </span>
          </div>
          <h1 className="mt-6 max-w-4xl text-[clamp(1.9rem,4.4vw,3.15rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
            {page.h1Lead}&nbsp;:
            <br />
            {page.h1Rest}
          </h1>
          <div
            className="mt-8 rounded-2xl border border-[#1C2443] bg-[#0E1430] p-5 sm:p-6"
            style={{ borderLeftWidth: 4, borderLeftColor: page.color }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">En bref</p>
            <p className="mt-3 text-sm leading-relaxed text-white/75">{page.enBref}</p>
            <CtaButtons
              candidaterHref={page.candidaterHref}
              candidaterLabel={`Candidater au ${page.titreShort}`}
              specialization={page.brochureSpecialization}
              sourceDetail={page.sourceDetail}
              accent={page.color}
            />
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">
            {page.btsShort} ou titre pro {page.titreShort} : le comparatif
          </h2>
          <div className="mt-8">
            <CompareTable
              btsLabel={page.btsShort}
              titreLabel={`Titre pro ${page.titreShort} · Byound`}
              rows={page.compareRows}
            />
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">
            Pourquoi choisir le {page.titreShort} plutôt que le {page.btsShort} ?
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {page.reasons.map((reason, index) => (
              <article
                key={reason.title}
                className="rounded-[24px] border border-[#1C2443] bg-[#0E1430] p-5"
              >
                <p className="text-sm font-semibold" style={{ color: page.color }}>
                  {index + 1}
                </p>
                <h3 className="mt-2 text-lg font-semibold">{reason.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{reason.body}</p>
              </article>
            ))}
          </div>
          <aside className="mt-6 rounded-2xl border border-[#1C2443] bg-[#0E1430] p-5">
            <p className="text-sm font-semibold text-white">Quand le {page.btsShort} est-il un meilleur choix ?</p>
            <p className="mt-2 text-sm leading-relaxed text-white/60">{page.whenBtsBetter}</p>
          </aside>
        </section>

        {page.skills.length > 0 ? (
          <section className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">Ce que vous apprenez</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {page.skills.map((block) => (
                <article key={block.number} className="rounded-[24px] border border-[#1C2443] bg-[#0E1430] p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                    {block.number}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold">{block.title}</h3>
                  <ul className="mt-3 space-y-1.5 text-sm text-white/60">
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {page.jobs.length > 0 ? (
          <section className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">
              Les métiers après le {page.titreShort}
            </h2>
            <div className="mt-6 flex flex-wrap gap-2">
              {page.jobs.map((job) => (
                <span
                  key={job}
                  className="rounded-full border border-[#1C2443] bg-[#0E1430] px-4 py-2 text-sm text-white/80"
                >
                  {job}
                </span>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mx-auto max-w-5xl px-5 pb-12 sm:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-[32px]">
            Questions fréquentes sur l’alternative au {page.btsShort}
          </h2>
          <div className="mt-8">
            <FaqList items={page.faq} />
          </div>
          <nav className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/50" aria-label="Pages liées">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-white">
                {link.label} →
              </Link>
            ))}
          </nav>
        </section>

        <FinalCta
          candidaterHref={page.candidaterHref}
          specialization={page.brochureSpecialization}
          sourceDetail={page.sourceDetail}
          accent={page.color}
        />
      </main>
    </EdgePremiumShell>
  );
}
