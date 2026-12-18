import Link from "next/link";
import { moduleThemeColor } from "@/lib/entreprise/module-theme-color";

export type LandingModuleChip = {
  id: string;
  title: string;
  domain: string;
};

export type LandingDraft = {
  id: string;
  title: string;
  updatedAt: string;
};

function formatDraftDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

function ZeroVisual() {
  return (
    <div
      aria-hidden
      className="relative h-[160px] overflow-hidden bg-[linear-gradient(150deg,#6E4BFF,#4B2FD6_60%,#2E1C9E)] max-[1099px]:h-[160px] min-[1100px]:h-[190px]"
    >
      <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[#A08BFF]/55 blur-2xl" />
      <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/14 px-4 py-3 backdrop-blur-[2px]">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/90">Votre cadrage</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["1 Besoin", "2 Objectifs", "3 Programme"].map((label) => (
            <span
              key={label}
              className="whitespace-nowrap rounded-full bg-white/18 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ModulesVisual({ modules }: { modules: LandingModuleChip[] }) {
  const chips = modules.slice(0, 3);
  return (
    <div
      aria-hidden
      className="relative flex h-[160px] items-center justify-center overflow-hidden bg-[linear-gradient(150deg,#EEF0FA,#E3E6F5)] px-5 min-[1100px]:h-[190px]"
    >
      <div className="flex max-w-[280px] flex-wrap items-center justify-center gap-2">
        {chips.map((item) => (
          <span
            key={item.id}
            className="inline-flex max-w-full items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0B1220] shadow-[0_6px_16px_rgba(11,18,32,.08)]"
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ background: moduleThemeColor(item.domain) }}
            />
            <span className="truncate">[Module] {item.title}</span>
          </span>
        ))}
        <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#5B6478] shadow-[0_6px_16px_rgba(11,18,32,.08)]">
          + ajouter
        </span>
      </div>
    </div>
  );
}

const cardClass =
  "group flex h-full flex-col overflow-hidden rounded-[28px] border border-[#E6E8F0] bg-white outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(11,18,32,.08)] focus-visible:ring-2 focus-visible:ring-[#6E4BFF] focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function CreerEtDemanderLanding({
  zeroHref,
  modulesHref,
  modules,
  drafts,
}: {
  zeroHref: string;
  modulesHref: string;
  modules: LandingModuleChip[];
  drafts: LandingDraft[];
}) {
  const shownDrafts = drafts.slice(0, 2);
  const extraDrafts = drafts.length > 2;

  return (
    <div className="space-y-5">
      {shownDrafts.length ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-semibold text-[#5B6478]">
          {shownDrafts.map((draft) => {
            const when = formatDraftDate(draft.updatedAt);
            return (
              <Link
                key={draft.id}
                href="/dashboard/entreprise/formations/suivi"
                className="rounded-full outline-none hover:text-[#0B1220] focus-visible:ring-2 focus-visible:ring-[#6E4BFF] focus-visible:ring-offset-2"
              >
                Reprendre : {draft.title}
                {when ? ` · modifié le ${when}` : ""} →
              </Link>
            );
          })}
          {extraDrafts ? (
            <Link
              href="/dashboard/entreprise/formations/suivi"
              className="rounded-full text-[#6E4BFF] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6E4BFF] focus-visible:ring-offset-2"
            >
              Voir tout
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-5 min-[1100px]:grid-cols-2">
        <Link href={zeroHref} className={cardClass}>
          <ZeroVisual />
          <div className="flex flex-1 flex-col px-7 pb-7 pt-[26px]">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1220]">Partir de zéro</h2>
            <p className="mt-2 text-[15px] leading-6 text-[#5B6478]">
              Décrivez votre besoin, vos objectifs et le programme souhaité. Byound construit la formation avec
              vous.
            </p>
            <div className="mt-4 mb-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#F3F0FF] px-2.5 py-1 text-[12.5px] font-semibold text-[#6E4BFF]">
                Sur mesure
              </span>
              <span className="rounded-full bg-[#F1F2F6] px-2.5 py-1 text-[12.5px] font-semibold text-[#5B6478]">
                Pour un besoin précis
              </span>
            </div>
            <span className="mt-auto inline-flex h-[50px] w-full items-center justify-center rounded-full bg-[#0B1220] px-5 text-[14px] font-bold text-white">
              Commencer →
            </span>
          </div>
        </Link>

        <Link href={modulesHref} className={cardClass}>
          <ModulesVisual modules={modules} />
          <div className="flex flex-1 flex-col px-7 pb-7 pt-[26px]">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1220]">Assembler des modules</h2>
            <p className="mt-2 text-[15px] leading-6 text-[#5B6478]">
              Composez un parcours avec les modules Byound, par thématique, puis indiquez qui participe.
            </p>
            <div className="mt-4 mb-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#F3F0FF] px-2.5 py-1 text-[12.5px] font-semibold text-[#6E4BFF]">
                Modules prêts
              </span>
              <span className="rounded-full bg-[#F1F2F6] px-2.5 py-1 text-[12.5px] font-semibold text-[#5B6478]">
                Plus rapide à lancer
              </span>
            </div>
            <span className="mt-auto inline-flex h-[50px] w-full items-center justify-center rounded-full bg-[#EEF0F6] px-5 text-[14px] font-bold text-[#0B1220]">
              Composer mon parcours →
            </span>
          </div>
        </Link>
      </div>

      <section className="rounded-3xl border border-[#E6E8F0] bg-white px-[26px] py-[22px]">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#9AA0B8]">Comment ça se passe</p>
        <ol className="mt-4 grid gap-5 min-[1100px]:grid-cols-3">
          {[
            {
              n: "1",
              title: "Vous composez",
              text: "Un dossier simple, en quelques étapes.",
            },
            {
              n: "2",
              title: "Byound reprend",
              text: "Nous vous envoyons une proposition dans Propositions.",
            },
            {
              n: "3",
              title: "Vous indiquez qui participe",
              text: "Personne n’est inscrit dans le LMS avant votre accord.",
            },
          ].map((step) => (
            <li key={step.n} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F0FF] text-[14px] font-extrabold text-[#6E4BFF]">
                {step.n}
              </span>
              <div>
                <p className="text-[15px] font-bold text-[#0B1220]">{step.title}</p>
                <p className="mt-0.5 text-[13px] leading-5 text-[#5B6478]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
