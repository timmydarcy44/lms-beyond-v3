"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Pencil, Presentation, Send, Sparkles } from "lucide-react";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import { AccountFormationRequestWizard } from "@/components/control/account-formation-request-wizard";
import { AccountSurMesureDeck } from "@/components/control/account-surmesure-deck";
import { TrainingProgramBuilder } from "@/components/super-admin/training-cms/training-program-builder";
import {
  type SurMesureCourse,
  splitPrerequisites,
  surmesureEditHref,
} from "@/lib/training-courses/surmesure-ui";
import { buildSessionPlan } from "@/lib/training-courses/surmesure-planning";

type WizardPerson = {
  userId: string;
  name: string;
  email: string;
  invited?: boolean;
};

type OrgAddress = {
  addressLine: string | null;
  addressZip: string | null;
  addressCity: string | null;
  siret?: string | null;
};

function PillList({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-[#8A93AE]">—</p>;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-2xl border border-[#1A2340] bg-[#0B1122] px-3 py-2 text-sm text-[#E8ECF8]"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function AccountSurMesurePresentation({
  organizationId,
  organizationName,
  initialCourse,
  people = [],
  contactEmail = null,
  contactName = null,
  orgAddress = null,
}: {
  organizationId: string;
  organizationName: string;
  initialCourse: SurMesureCourse;
  people?: WizardPerson[];
  contactEmail?: string | null;
  contactName?: string | null;
  orgAddress?: OrgAddress | null;
}) {
  const router = useRouter();
  const [course, setCourse] = useState(initialCourse);
  const [structure, setStructure] = useState<TrainingProgramSection[]>(
    initialCourse.program_structure ?? [],
  );
  const [generating, setGenerating] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [foreignClients, setForeignClients] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, []);

  useEffect(() => {
    try {
      const warning = sessionStorage.getItem("byound.surmesure.densityWarning");
      if (warning?.trim()) {
        setNotice(warning.trim());
        sessionStorage.removeItem("byound.surmesure.densityWarning");
      }
    } catch {
      /* ignore */
    }
  }, []);

  const prerequisites = splitPrerequisites(course.prerequisites).filter(Boolean);
  const sectionsCount = structure.length;
  const chaptersCount = structure.reduce((n, s) => n + s.chapters.length, 0);
  const subchaptersCount = structure.reduce(
    (n, s) => n + s.chapters.reduce((m, c) => m + c.subchapters.length, 0),
    0,
  );
  const sessionPlan = useMemo(
    () => buildSessionPlan(structure, course.duration),
    [structure, course.duration],
  );

  async function persistStructure(next: TrainingProgramSection[]) {
    try {
      const res = await fetch(
        `/api/super/comptes-clients/${organizationId}/surmesure/${course.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ program_structure: next }),
        },
      );
      const json = (await res.json()) as { course?: SurMesureCourse; error?: string };
      if (!res.ok || !json.course) throw new Error(json.error || "Maj structure impossible");
      setCourse({ ...json.course, program_structure: next });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Maj structure impossible");
    }
  }

  function onStructureChange(next: TrainingProgramSection[]) {
    setStructure(next);
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      void persistStructure(next);
    }, 450);
  }

  async function regenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/super/comptes-clients/${organizationId}/surmesure/${course.id}/generate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );
      const json = (await res.json()) as {
        course?: SurMesureCourse;
        program_structure?: TrainingProgramSection[];
        error?: string;
        warning?: string;
      };
      if (!res.ok) throw new Error(json.error || "Génération impossible");
      const next = json.program_structure ?? json.course?.program_structure ?? [];
      setStructure(next);
      if (json.course) setCourse(json.course);
      setNotice(json.warning?.trim() || "Structure régénérée.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Génération impossible");
    } finally {
      setGenerating(false);
    }
  }

  async function proposeToClient(confirmForeignClients = false) {
    setProposing(true);
    setError(null);
    try {
      if (persistTimer.current) {
        clearTimeout(persistTimer.current);
        persistTimer.current = null;
        await persistStructure(structure);
      }
      const res = await fetch(
        `/api/super/comptes-clients/${organizationId}/surmesure/${course.id}/propose`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirmForeignClients }),
        },
      );
      const json = (await res.json()) as {
        course?: SurMesureCourse;
        error?: string;
        code?: string;
        foreignClients?: string[];
      };
      if (res.status === 409 && json.code === "foreign_client_mention") {
        setForeignClients(json.foreignClients ?? []);
        setError(json.error || "Cette proposition mentionne un autre client.");
        return;
      }
      if (!res.ok || !json.course) throw new Error(json.error || "Proposition impossible");
      setForeignClients([]);
      setCourse(json.course);
      setNotice(
        "Proposition envoyée : la RH la retrouvera dans Formations → Proposition de formation.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Proposition impossible");
    } finally {
      setProposing(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="overflow-hidden rounded-[32px] border border-[#6E5BFF]/35 bg-gradient-to-br from-[#1A1440] via-[#111831] to-[#0A0F1E] p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#C4B8FF]">
          Sur-mesure · {organizationName}
        </p>
        <h1 className="mt-3 max-w-3xl text-[34px] font-extrabold tracking-[-1px] text-white">
          {course.title}
        </h1>
        {course.short_description ? (
          <p className="mt-3 max-w-2xl text-base text-[#C9D2E8]">{course.short_description}</p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2 text-xs">
          {[
            course.duration,
            course.level,
            course.domain,
            course.proposal_status === "change_requested"
              ? "Modification demandée par la RH"
              : course.proposal_status === "accepted"
                ? "Acceptée par la RH"
                : course.proposed_at
                  ? "Proposée au client"
                  : null,
            sectionsCount ? `${sectionsCount} sections` : null,
            chaptersCount ? `${chaptersCount} chapitres` : null,
            subchaptersCount ? `${subchaptersCount} sous-chapitres` : null,
          ]
            .filter(Boolean)
            .map((item) => (
              <span key={String(item)} className="rounded-full bg-white/10 px-3 py-1 text-[#E8ECF8]">
                {item}
              </span>
            ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={proposing}
            onClick={() => void proposeToClient()}
            className="inline-flex items-center gap-2 rounded-full bg-[#6BE39B] px-4 py-2 text-sm font-semibold text-[#0A0F1E] disabled:opacity-50"
          >
            {proposing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {course.proposal_status === "change_requested"
              ? "Renvoyer la proposition à la RH"
              : course.proposed_at
                ? "Mettre à jour la proposition"
                : "Proposer aux clients"}
          </button>
          <button
            type="button"
            onClick={() => setQuoteOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white"
          >
            <FileText className="h-4 w-4" /> Créer un devis
          </button>
          <button
            type="button"
            onClick={() => setDeckOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]"
          >
            <Presentation className="h-4 w-4" /> Présentation
          </button>
          <Link
            href={surmesureEditHref(organizationId, course.id)}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white"
          >
            <Pencil className="h-4 w-4" /> Modifier la fiche
          </Link>
          <button
            type="button"
            disabled={generating}
            onClick={() => void regenerate()}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {structure.length ? "Régénérer la structure" : "Créer avec Byound AI"}
          </button>
        </div>
        <p className="mt-3 max-w-xl text-xs text-[#8A93AE]">
          Le devis Sur-mesure n’est pas figé ici : le tarif dépend des formateurs selon les
          compétences à animer. Le CTA ouvre une demande de dossier à finaliser ensuite.
        </p>
      </header>

      {error ? <p className="text-sm text-[#FF8A9B]">{error}</p> : null}
      {foreignClients.length ? (
        <div className="rounded-[24px] border border-[#FFB020]/40 bg-[#2A2208] p-4">
          <p className="text-sm font-semibold text-[#FFB020]">
            Cette proposition mentionne {foreignClients.join(", ")}. Vérifiez avant l’envoi.
          </p>
          <button
            type="button"
            disabled={proposing}
            onClick={() => void proposeToClient(true)}
            className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E] disabled:opacity-50"
          >
            Confirmer l’envoi malgré tout
          </button>
        </div>
      ) : null}
      {notice ? <p className="text-sm text-[#6BE39B]">{notice}</p> : null}
      {course.proposal_status === "accepted" ? (
        <div className="rounded-[24px] border border-[#6BE39B]/35 bg-[#163228] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6BE39B]">
            Proposition acceptée
          </p>
          <p className="mt-2 text-sm text-[#E8ECF8]">
            {organizationName} a accepté « {course.title} »
            {course.proposal_accepted_at
              ? ` le ${new Date(course.proposal_accepted_at).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}`
              : ""}
            . Enchaînez sur un devis : la proposition n’a pas valeur de devis, puis la convention.
          </p>
        </div>
      ) : null}
      {course.proposal_status === "change_requested" ? (
        <div className="rounded-[24px] border border-[#FFB020]/35 bg-[#2A2208] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#FFB020]">
            Demande de modification RH
          </p>
          {course.proposal_change_request ? (
            <p className="mt-2 whitespace-pre-wrap text-sm text-[#E8ECF8]">
              {course.proposal_change_request}
            </p>
          ) : null}
          <p className="mt-3 text-sm text-[#C9D2E8]">
            Modifiez le programme ci-dessous, puis renvoyez la proposition.
          </p>
          <button
            type="button"
            className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]"
            onClick={() =>
              document.getElementById("programme-structure")?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Modifier la structure
          </button>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#C4B8FF]">
            Objectifs pédagogiques
          </h2>
          <div className="mt-3">
            <PillList items={course.objectives ?? []} />
          </div>
        </section>
        <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#C4B8FF]">
            Prérequis
          </h2>
          <div className="mt-3">
            <PillList items={prerequisites} />
          </div>
        </section>
        <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#C4B8FF]">
            Compétences
          </h2>
          <div className="mt-3">
            <PillList items={course.skills ?? []} />
          </div>
        </section>
        <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#C4B8FF]">
            Public & besoins
          </h2>
          <div className="mt-3 space-y-3">
            <PillList items={course.audience ?? []} />
            {course.specific_needs ? (
              <p className="rounded-2xl border border-[#26304F] bg-[#0B1122] px-3 py-2 text-sm text-[#C9D2E8]">
                {course.specific_needs}
              </p>
            ) : null}
          </div>
        </section>
      </div>

      {(course.intra_price != null || course.inter_price != null) && (
        <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#8A93AE]">Tarifs</h2>
          <p className="mt-2 text-sm text-[#E8ECF8]">
            {[
              course.intra_price != null ? `${course.intra_price} € HT intra` : null,
              course.inter_price != null ? `${course.inter_price} € HT inter` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </section>
      )}

      {structure.length > 0 ? (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-extrabold">Planning pédagogique</h2>
            <p className="mt-1 text-sm text-[#8A93AE]">
              Répartition automatique des sections sur Matinée / Après-midi selon la durée (
              {course.duration || "—"}).
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {sessionPlan.map((slot) => (
              <article
                key={slot.label}
                className="rounded-[24px] border border-[#26304F] bg-[#111831] p-4"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#C4B8FF]">
                  {slot.label}
                </p>
                {slot.sections.length === 0 ? (
                  <p className="mt-2 text-sm text-[#8A93AE]">Aucune section assignée</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {slot.sections.map((section, localIdx) => {
                      const globalIndex = slot.sectionIndexes[localIdx] ?? localIdx;
                      return (
                        <li
                          key={section.id}
                          className="rounded-xl border border-[#1A2340] bg-[#0B1122] px-3 py-2"
                        >
                          <p className="text-xs text-[#8A93AE]">Section {globalIndex + 1}</p>
                          <p className="text-sm font-semibold text-white">{section.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#8A93AE]">
                            {section.chapters.length} chapitre(s) ·{" "}
                            {section.chapters.reduce((n, c) => n + c.subchapters.length, 0)}{" "}
                            sous-chapitre(s)
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section id="programme-structure" className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold">Programme détaillé</h2>
          <p className="mt-1 text-sm text-[#8A93AE]">
            Ajoutez, renommez ou retirez des sections, chapitres et sous-chapitres. L’enregistrement
            est automatique ; renvoyez ensuite la proposition à la RH.
          </p>
        </div>
        <div className="overflow-hidden rounded-[28px] bg-white p-4 text-[#111827] sm:p-5">
          <TrainingProgramBuilder
            sections={structure}
            onChange={onStructureChange}
            onAiGenerate={() => void regenerate()}
            aiGenerating={generating}
          />
        </div>
      </section>

      {quoteOpen ? (
        <AccountFormationRequestWizard
          orgId={organizationId}
          orgName={organizationName}
          contactEmail={contactEmail}
          contactName={contactName}
          orgAddress={orgAddress}
          people={people}
          initialCourseId={course.id}
          quoteMode="surmesure"
          onClose={() => setQuoteOpen(false)}
          onDone={(message) => {
            setNotice(message);
            setQuoteOpen(false);
            router.push(`/super/organisations/${organizationId}?tab=dossiers`);
          }}
        />
      ) : null}

      {deckOpen ? (
        <AccountSurMesureDeck
          organizationId={organizationId}
          organizationName={organizationName}
          course={{ ...course, program_structure: structure }}
          defaultEmail={contactEmail}
          defaultName={contactName}
          onClose={() => setDeckOpen(false)}
        />
      ) : null}
    </div>
  );
}
