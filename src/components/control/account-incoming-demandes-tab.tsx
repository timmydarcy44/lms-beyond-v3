"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { FormationDossierSheet } from "@/components/super-admin/formation-dossier-sheet";
import { parseFetchJson } from "@/lib/api/parse-fetch-json";
import { EmptyState } from "./chrome";
import {
  isSurmesureClientRequest,
  FORMATION_DOSSIER_SOURCE_LABELS,
  type FormationDossierSource,
} from "@/lib/formation-dossier/constants";
import type { FormationDossierBoardCard } from "@/lib/formation-dossier/board";
import { countProgram } from "@/lib/training-courses/program-mutations";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { surmesureDetailHref } from "@/lib/training-courses/surmesure-ui";
import {
  formatPreferredDateFr,
  parseNotedParticipants,
  parsePreferredDateIso,
} from "@/lib/formation-dossier/preferred-date";

function shortWhen(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

export function AccountIncomingDemandesTab({ organizationId }: { organizationId: string }) {
  const [cards, setCards] = useState<FormationDossierBoardCard[]>([]);
  const [courses, setCourses] = useState<SurMesureCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dossiersRes, coursesRes] = await Promise.all([
        fetch(
          `/api/super-admin/crm/formation-dossiers?organization_id=${organizationId}&enriched=1&inbox=account`,
        ),
        fetch(`/api/super/comptes-clients/${organizationId}/surmesure`),
      ]);
      const dossiersJson = await parseFetchJson<{ dossiers?: FormationDossierBoardCard[] }>(dossiersRes);
      const coursesJson = (await coursesRes.json().catch(() => ({}))) as { courses?: SurMesureCourse[] };
      setCards(dossiersJson.dossiers ?? []);
      setCourses(coursesJson.courses ?? []);
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const courseById = new Map(courses.map((course) => [course.id, course]));

  return (
    <div className="mt-5 space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-white">Demandes entrantes</h2>
        <p className="mt-1 max-w-2xl text-sm text-[#8A93AE]">
          Tout ce que l’entreprise envoie depuis le dashboard : catalogue / session et formations rédigées pour
          Byound. Les dossiers traités passent ensuite dans Dossiers formation.
        </p>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-[#8A93AE]">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
        </p>
      ) : cards.length === 0 ? (
        <EmptyState title="Aucune demande en attente sur ce compte." />
      ) : (
        <ul className="space-y-3">
          {cards.map((card) => {
            const surmesure = isSurmesureClientRequest(card);
            const course = card.training_course_id ? courseById.get(card.training_course_id) : undefined;
            const counts = course?.program_structure ? countProgram(course.program_structure) : null;
            const sourceLabel =
              FORMATION_DOSSIER_SOURCE_LABELS[card.source as FormationDossierSource] ?? card.source;
            const wished = parsePreferredDateIso(card.notes);
            const collabCount = parseNotedParticipants(card.notes).length;
            return (
              <li key={card.id}>
                <div className="flex flex-col gap-3 rounded-[24px] border border-[#1A2340] bg-[#111831] p-5 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setSelectedId(card.id)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#6E5BFF]/20 px-2 py-0.5 text-[11px] font-semibold text-[#C4BAFF]">
                        {surmesure ? "Sur-mesure" : "Formation"}
                      </span>
                      <span className="rounded-full bg-[#0A0C1B] px-2 py-0.5 text-[11px] text-[#9AA3BD]">
                        {sourceLabel}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-base font-extrabold text-[#F2F4FA]">
                      {card.course_title || "Formation à préciser"}
                    </p>
                    <p className="mt-1 text-sm text-[#9AA3BD]">
                      {[
                        counts
                          ? `${counts.sections} sections · ${counts.chapters} chapitres · ${counts.subchapters} sous-chapitres`
                          : null,
                        wished ? `Date RH : ${formatPreferredDateFr(wished)}` : null,
                        collabCount
                          ? `${collabCount} collaborateur${collabCount > 1 ? "s" : ""}`
                          : null,
                        shortWhen(card.updated_at),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </button>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {course ? (
                      <Link
                        href={surmesureDetailHref(organizationId, course.id)}
                        className="rounded-full border border-[#26304F] px-3 py-1.5 text-xs font-semibold text-[#C4BAFF]"
                      >
                        Fiche pédagogique
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setSelectedId(card.id)}
                      className="rounded-full bg-[#6E5BFF] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Ouvrir le dossier
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <FormationDossierSheet
        dossierId={selectedId}
        onClose={() => setSelectedId(null)}
        onChanged={() => void load()}
      />
    </div>
  );
}
