"use client";

import { useState } from "react";
import { Download, Loader2, MessageSquarePlus, Printer } from "lucide-react";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { splitPrerequisites } from "@/lib/training-courses/surmesure-ui";
import { buildSessionPlan } from "@/lib/training-courses/surmesure-planning";
import {
  formatProposalDate,
  proposalStatusLabel,
} from "@/lib/training-courses/surmesure-proposals";
import { cn } from "@/lib/utils";

function PillList({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-white/45">—</p>;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white/90"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function OrgSurMesureProposalFiche({
  course: initialCourse,
  organizationName,
}: {
  course: SurMesureCourse;
  organizationName: string;
}) {
  const [course, setCourse] = useState(initialCourse);
  const [message, setMessage] = useState("");
  const [requestOpen, setRequestOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const structure = course.program_structure ?? [];
  const sessionPlan = buildSessionPlan(structure, course.duration);
  const prerequisites = splitPrerequisites(course.prerequisites).filter(Boolean);

  async function downloadPdf() {
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/entreprise/formations/propositions/${course.id}/pdf`,
      );
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || "Téléchargement impossible");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `proposition-formation.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Téléchargement impossible");
    } finally {
      setDownloading(false);
    }
  }

  async function submitChangeRequest() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/entreprise/formations/propositions/${course.id}/change-request`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        },
      );
      const json = (await res.json()) as { course?: SurMesureCourse; error?: string };
      if (!res.ok || !json.course) throw new Error(json.error || "Envoi impossible");
      setCourse(json.course);
      setRequestOpen(false);
      setMessage("");
      setNotice("Demande de modification envoyée à Byound.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
        >
          <Printer className="h-4 w-4" /> Imprimer
        </button>
        <button
          type="button"
          disabled={downloading}
          onClick={() => void downloadPdf()}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Télécharger
        </button>
        <button
          type="button"
          onClick={() => setRequestOpen((open) => !open)}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white"
        >
          <MessageSquarePlus className="h-4 w-4" /> Demander une modification
        </button>
      </div>

      {error ? <p className="no-print text-sm text-[#FF8A9B]">{error}</p> : null}
      {notice ? <p className="no-print text-sm text-[#6BE39B]">{notice}</p> : null}

      {requestOpen ? (
        <div className="no-print rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <p className="text-sm font-semibold text-white">Demande de modification</p>
          <p className="mt-1 text-sm text-white/50">
            Décrivez ce que vous souhaitez ajuster. Byound mettra à jour la fiche puis vous la
            reproposera.
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            className="mt-3 w-full rounded-xl border border-white/15 bg-[#0b0a12] px-3 py-2 text-sm text-white outline-none focus:border-white/40"
            placeholder="Ex. allonger la durée, ajouter un module sur…"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void submitChangeRequest()}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
            >
              {saving ? "Envoi…" : "Envoyer"}
            </button>
            <button
              type="button"
              onClick={() => setRequestOpen(false)}
              className="rounded-full px-4 py-2 text-sm text-white/70"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : null}

      <article
        className={cn(
          "print-fiche space-y-6 rounded-[28px] border border-white/10 bg-[#111018] p-6 sm:p-8",
        )}
      >
        <header className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
            Proposition de formation · {organizationName}
          </p>
          <h2 className="text-3xl font-extrabold tracking-tight text-white">{course.title}</h2>
          {course.short_description ? (
            <p className="max-w-3xl text-sm text-white/65">{course.short_description}</p>
          ) : null}
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              course.duration,
              course.level,
              course.domain,
              proposalStatusLabel(course.proposal_status),
              course.proposed_at ? `Proposée le ${formatProposalDate(course.proposed_at)}` : null,
            ]
              .filter(Boolean)
              .map((item) => (
                <span
                  key={String(item)}
                  className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-white/80"
                >
                  {item}
                </span>
              ))}
          </div>
        </header>

        {course.proposal_status === "change_requested" && course.proposal_change_request ? (
          <section className="rounded-2xl border border-amber-300/25 bg-amber-300/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-200">
              Modification demandée
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-white/85">
              {course.proposal_change_request}
            </p>
          </section>
        ) : null}

        {course.long_description ? (
          <section>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
              Description
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm text-white/80">{course.long_description}</p>
          </section>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          <section>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
              Objectifs pédagogiques
            </h3>
            <div className="mt-3">
              <PillList items={course.objectives ?? []} />
            </div>
          </section>
          <section>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
              Prérequis
            </h3>
            <div className="mt-3">
              <PillList items={prerequisites} />
            </div>
          </section>
          <section>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
              Compétences
            </h3>
            <div className="mt-3">
              <PillList items={course.skills ?? []} />
            </div>
          </section>
          <section>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
              Public
            </h3>
            <div className="mt-3">
              <PillList items={course.audience ?? []} />
            </div>
          </section>
        </div>

        {course.specific_needs ? (
          <section>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
              Besoins spécifiques
            </h3>
            <p className="mt-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white/80">
              {course.specific_needs}
            </p>
          </section>
        ) : null}

        {structure.length > 0 ? (
          <>
            <section className="space-y-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
                Planning pédagogique
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {sessionPlan.map((slot) => (
                  <article key={slot.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-white/45">
                      {slot.label}
                    </p>
                    {slot.sections.length === 0 ? (
                      <p className="mt-2 text-sm text-white/45">Aucune section assignée</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {slot.sections.map((section) => (
                          <li key={section.id} className="text-sm font-medium text-white">
                            {section.title}
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-white/50">
                Programme détaillé
              </h3>
              <ol className="space-y-4">
                {structure.map((section, sIdx) => (
                  <li key={section.id} className="rounded-2xl border border-white/10 p-4">
                    <p className="text-base font-semibold text-white">
                      {sIdx + 1}. {section.title}
                    </p>
                    {section.description ? (
                      <p className="mt-1 text-sm text-white/55">{section.description}</p>
                    ) : null}
                    <ul className="mt-3 space-y-2">
                      {section.chapters.map((chapter, cIdx) => (
                        <li key={chapter.id}>
                          <p className="text-sm text-white/85">
                            {sIdx + 1}.{cIdx + 1} {chapter.title}
                          </p>
                          {chapter.subchapters.length ? (
                            <ul className="mt-1 list-disc pl-5 text-sm text-white/55">
                              {chapter.subchapters.map((sub) => (
                                <li key={sub.id}>{sub.title}</li>
                              ))}
                            </ul>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>
          </>
        ) : null}
      </article>

      <style>{`
        @media print {
          nav,
          aside,
          .no-print,
          header.mb-6 {
            display: none !important;
          }
          body {
            background: white !important;
            color: black !important;
          }
          .print-fiche {
            border: none !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          .print-fiche * {
            color: black !important;
            border-color: #ddd !important;
            background: transparent !important;
          }
        }
      `}</style>
    </div>
  );
}
