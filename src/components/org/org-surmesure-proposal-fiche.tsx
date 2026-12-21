"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Award,
  Clock3,
  Download,
  Layers3,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Users,
} from "lucide-react";
import { DayColumn } from "@/components/org/proposal/day-column";
import { FactTile } from "@/components/org/proposal/fact-tile";
import { ObjectiveTile } from "@/components/org/proposal/objective-tile";
import { SectionCard } from "@/components/org/proposal/section-card";
import { StepBanner } from "@/components/org/proposal/step-banner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { QUALIOPI_HANDICAP_REFERENT_SHORT } from "@/lib/qualiopi/public-copy";
import {
  durationDays,
  durationLabel,
  formatPriceHt,
  formatValidUntil,
  isOpcoFundable,
  proposalChipLabel,
  resolveProposalUiStatus,
  totalHoursLabel,
} from "@/lib/training-courses/proposal-view";
import { buildSessionPlan } from "@/lib/training-courses/surmesure-planning";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { splitPrerequisites } from "@/lib/training-courses/surmesure-ui";
import { formatEuro } from "@/lib/money/format-euro";
import { cn } from "@/lib/utils";

function StatusChip({
  status,
}: {
  status: ReturnType<typeof resolveProposalUiStatus>;
}) {
  const label = proposalChipLabel(status);
  if (status === "accepted") {
    return (
      <span className="rounded-full bg-[#E1F6EA] px-3 py-1 text-[12px] font-extrabold text-[#0C6B3A]">
        {label}
      </span>
    );
  }
  if (status === "expired" || status === "refused") {
    return (
      <span className="rounded-full bg-[#E8E8E4] px-3 py-1 text-[12px] font-extrabold text-[#5B6380]">
        {label}
      </span>
    );
  }
  if (status === "draft") {
    return (
      <span className="rounded-full bg-white/14 px-3 py-1 text-[12px] font-extrabold text-white">
        {label}
      </span>
    );
  }
  return (
    <span className="rounded-full bg-[#F2CF6B] px-3 py-1 text-[12px] font-extrabold text-[#3A2800]">
      {label}
    </span>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1230]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-modal-title"
    >
      <div className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="proposal-modal-title" className="text-xl font-extrabold text-[#0E1230]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-2 text-xl text-[#5B6380] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6E5BFF]"
            aria-label="Fermer"
          >
            ×
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function OrgSurMesureProposalFiche({
  course: initialCourse,
  organizationName,
  readOnly = false,
  backHref = "/dashboard/entreprise/formations/propositions",
  backLabel = "Toutes les propositions",
}: {
  course: SurMesureCourse;
  organizationName: string;
  readOnly?: boolean;
  backHref?: string;
  backLabel?: string;
}) {
  const [course, setCourse] = useState(initialCourse);
  const [message, setMessage] = useState("");
  const [requestOpen, setRequestOpen] = useState(false);
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [programOpen, setProgramOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<
    Array<{ id: string; number: string | null; amount_ht_cents: number; training_course_id: string | null }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch("/api/dashboard/entreprise/factures");
      const json = (await res.json().catch(() => ({}))) as {
        invoices?: Array<{
          id: string;
          number: string | null;
          amount_ht_cents: number;
          training_course_id: string | null;
        }>;
      };
      if (cancelled || !res.ok) return;
      setInvoices(
        (json.invoices ?? []).filter((inv) => inv.training_course_id === course.id),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [course.id]);

  const courseInvoices = invoices.filter(
    (inv) => inv.training_course_id === course.id,
  );

  const status = resolveProposalUiStatus(course);
  const accepted = status === "accepted";
  const expired = status === "expired";
  const canAccept = !accepted && !expired && status !== "refused" && status !== "draft";
  const structure = course.program_structure ?? [];
  const sessionPlan = useMemo(
    () => buildSessionPlan(structure, course.duration),
    [structure, course.duration],
  );
  const days = useMemo(() => {
    const map = new Map<number, typeof sessionPlan>();
    for (const slot of sessionPlan) {
      const list = map.get(slot.day) ?? [];
      list.push(slot);
      map.set(slot.day, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [sessionPlan]);
  const prerequisites = splitPrerequisites(course.prerequisites).filter(Boolean);
  const price = formatPriceHt(course.intra_price);
  const validUntil = formatValidUntil(course.proposal_valid_until);
  const daysCount = durationDays(course.duration);
  const duration = durationLabel(course.duration);
  const hours = totalHoursLabel(course.duration);
  const formatValue = course.formats?.filter(Boolean)[0] ?? null;
  const groupSize = course.max_intra_participants ?? null;
  const opco = isOpcoFundable(course);
  const objectives = (course.objectives ?? []).map((s) => s.trim()).filter(Boolean);
  const skills = (course.skills ?? []).map((s) => s.trim()).filter(Boolean);
  const audience = (course.audience ?? []).map((s) => s.trim()).filter(Boolean);
  const evalTiles = [
    course.proposal_eval_before?.trim()
      ? { kicker: "Avant", title: "Test de positionnement", text: course.proposal_eval_before.trim() }
      : null,
    course.proposal_eval_during?.trim()
      ? { kicker: "Pendant", title: "Mises en situation et quiz", text: course.proposal_eval_during.trim() }
      : null,
    course.proposal_eval_after?.trim()
      ? { kicker: "Après", title: "Open Badge par participant", text: course.proposal_eval_after.trim() }
      : null,
  ].filter(Boolean) as Array<{ kicker: string; title: string; text: string }>;
  const trainerName = course.trainer_name?.trim() || null;
  const trainerHeadline = course.trainer_headline?.trim() || null;
  const handicap = course.handicap_referent?.trim() || QUALIOPI_HANDICAP_REFERENT_SHORT;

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

  async function submitChangeRequest(preset?: string) {
    const payload = (preset ?? message).trim();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/entreprise/formations/propositions/${course.id}/change-request`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: payload }),
        },
      );
      const json = (await res.json()) as { course?: SurMesureCourse; error?: string };
      if (!res.ok || !json.course) throw new Error(json.error || "Envoi impossible");
      setCourse(json.course);
      setRequestOpen(false);
      setMessage("");
      setNotice("Demande envoyée à Byound.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible");
    } finally {
      setSaving(false);
    }
  }

  async function acceptProposal() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/entreprise/formations/propositions/${course.id}/accept`,
        { method: "POST" },
      );
      const json = (await res.json()) as { course?: SurMesureCourse; error?: string };
      if (!res.ok || !json.course) throw new Error(json.error || "Acceptation impossible");
      setCourse(json.course);
      setAcceptOpen(false);
      setNotice("Programme accepté. Byound vous envoie un devis : il fera seul foi pour le tarif.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Acceptation impossible");
    } finally {
      setSaving(false);
    }
  }

  const acceptButton = readOnly ? null : canAccept ? (
    <button
      type="button"
      onClick={() => setAcceptOpen(true)}
      className="inline-flex items-center justify-center rounded-full bg-[#0E1230] px-5 py-3 text-sm font-extrabold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E5BFF]"
    >
      Accepter la proposition →
    </button>
  ) : expired ? (
    <button
      type="button"
      onClick={() => {
        setMessage("Nous souhaiterions une nouvelle proposition : celle-ci n’est plus valable.");
        setRequestOpen(true);
      }}
      className="inline-flex items-center justify-center rounded-full bg-[#0E1230] px-5 py-3 text-sm font-extrabold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E5BFF]"
    >
      Demander une nouvelle proposition
    </button>
  ) : null;

  const secondaryBtn =
    "inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <div className="space-y-5 text-[15px] text-[#0E1230]">
      {error ? <p className="text-sm font-semibold text-[#B42318]">{error}</p> : null}
      {notice ? <p className="text-sm font-semibold text-[#0C6B3A]">{notice}</p> : null}

      <section className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#0E1230,#1A1650_60%,#2B1E8F)] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 left-24 h-64 w-64 rounded-full bg-[#6E5BFF]/20" />
        <div className="relative grid gap-8 min-[1100px]:grid-cols-[1fr_340px]">
          <div>
            <Link
              href={backHref}
              className="text-sm font-semibold text-white/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              ‹ {backLabel}
            </Link>
            <div className="mt-4 flex flex-wrap gap-2">
              <StatusChip status={status} />
              <span className="rounded-full bg-white/12 px-3 py-1 text-[12px] font-extrabold text-white">
                Sur mesure pour {organizationName}
              </span>
            </div>
            <h1 className="mt-4 max-w-3xl text-[44px] font-extrabold leading-[1.05] tracking-[-1.2px]">
              {course.title}
            </h1>
            {course.short_description ? (
              <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-white/75">
                {course.short_description}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={() => void downloadPdf()} disabled={downloading} className={secondaryBtn}>
                {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Télécharger le PDF
              </button>
              {readOnly || status === "draft" ? null : (
              <button type="button" onClick={() => setRequestOpen(true)} className={secondaryBtn}>
                <MessageSquarePlus className="h-4 w-4" /> Demander une modification
              </button>
              )}
            </div>
          </div>

          <aside className="rounded-[28px] bg-white p-5 text-[#0E1230]">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#6E5BFF]">
              Votre proposition
            </p>
            {price ? (
              <p className="mt-3 text-[40px] font-extrabold tracking-[-1px] leading-none">
                {price} <span className="text-[18px] font-bold text-[#5B6380]">HT</span>
              </p>
            ) : null}
            {groupSize != null ? (
              <p className="mt-2 text-[14px] text-[#5B6380]">
                pour tout le groupe, jusqu’à {groupSize} personnes
              </p>
            ) : null}
            {opco ? (
              <p className="mt-4 rounded-2xl bg-[#E1F6EA] px-3 py-2 text-[13px] font-semibold text-[#0C6B3A]">
                Finançable par votre OPCO. On monte le dossier avec vous.
              </p>
            ) : null}
            <div className="mt-5">{acceptButton}</div>
            {courseInvoices.length ? (
              <div className="mt-4 space-y-2 border-t border-[#ECECF2] pt-4">
                <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#6E5BFF]">
                  Factures
                </p>
                {courseInvoices.map((inv) => (
                  <a
                    key={inv.id}
                    href={`/api/dashboard/entreprise/factures/${inv.id}/pdf`}
                    className="flex items-center justify-between rounded-2xl bg-[#F4F4F1] px-3 py-2 text-[13px] font-semibold text-[#0E1230]"
                  >
                    <span>{inv.number || "Facture"}</span>
                    <span>{formatEuro(inv.amount_ht_cents)} HT</span>
                  </a>
                ))}
              </div>
            ) : null}
            {validUntil ? (
              <p className="mt-3 text-[12px] text-[#5B6380]">Valable jusqu’au {validUntil}</p>
            ) : null}
            {expired && !validUntil ? (
              <p className="mt-3 text-[12px] text-[#5B6380]">Cette proposition n’est plus valable.</p>
            ) : null}
          </aside>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {duration ? (
          <FactTile icon={Clock3} label="Durée" value={duration} hint={hours} />
        ) : null}
        {formatValue ? (
          <FactTile icon={Layers3} label="Format" value={formatValue} />
        ) : null}
        {groupSize != null ? (
          <FactTile icon={Users} label="Groupe" value={`Jusqu’à ${groupSize}`} />
        ) : null}
        {course.level?.trim() ? (
          <FactTile icon={Sparkles} label="Niveau" value={course.level.trim()} />
        ) : null}
        {course.badge_name?.trim() ? (
          <FactTile icon={Award} label="À la clé" value="Open Badge" hint={course.badge_name.trim()} />
        ) : null}
      </div>

      {objectives.length ? (
        <SectionCard
          kicker={daysCount ? `À la fin des ${daysCount} jours` : "Objectifs"}
          title="Ce que vos équipes sauront faire"
        >
          <div className="grid gap-3 md:grid-cols-2">
            {objectives.map((item, index) => (
              <ObjectiveTile key={item} index={index + 1} text={item} />
            ))}
          </div>
          {skills.length ? (
            <div className="mt-6">
              <p className="text-[13px] font-semibold text-[#5B6380]">Compétences travaillées</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-[#6E5BFF]/12 px-3 py-1 text-[13px] font-semibold text-[#6E5BFF]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </SectionCard>
      ) : null}

      {days.length ? (
        <SectionCard
          kicker="Programme"
          title={
            daysCount
              ? `${daysCount} jour${daysCount > 1 ? "s" : ""}, ${sessionPlan.length} temps forts`
              : "Programme"
          }
          action={
            <button
              type="button"
              onClick={() => setProgramOpen(true)}
              className="text-sm font-extrabold text-[#6E5BFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6E5BFF]"
            >
              Voir le programme détaillé →
            </button>
          }
        >
          <div className={cn("grid gap-4", days.length === 1 ? "grid-cols-1" : "md:grid-cols-2")}>
            {days.map(([day, slots]) => (
              <DayColumn key={day} day={day} slots={slots} durationRaw={course.duration} />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {evalTiles.length ? (
        <SectionCard kicker="Suivi et évaluation" title="Comment on mesure les progrès">
          <div className="grid gap-4 md:grid-cols-3">
            {evalTiles.map((tile, index) => (
              <article key={tile.kicker} className="relative rounded-[28px] bg-[#F4F3FA] p-5">
                <p className="text-[12px] font-extrabold uppercase tracking-wide text-[#6E5BFF]">
                  {tile.kicker}
                </p>
                <p className="mt-2 text-[18px] font-extrabold text-[#0E1230]">{tile.title}</p>
                <p className="mt-2 text-[15px] text-[#5B6380]">{tile.text}</p>
                {index < evalTiles.length - 1 ? (
                  <span className="absolute -right-3 top-1/2 hidden text-[#6E5BFF] md:block" aria-hidden>
                    →
                  </span>
                ) : null}
              </article>
            ))}
          </div>
        </SectionCard>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {audience.length ? (
          <SectionCard kicker="Pour qui" className="p-5 sm:p-6">
            <ul className="space-y-2 text-[15px] text-[#5B6380]">
              {audience.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </SectionCard>
        ) : null}
        {prerequisites.length ? (
          <SectionCard kicker="Prérequis" className="p-5 sm:p-6">
            <ul className="space-y-2 text-[15px] text-[#5B6380]">
              {prerequisites.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </SectionCard>
        ) : null}
        <SectionCard kicker="Accessibilité" className="p-5 sm:p-6">
          <p className="text-[15px] text-[#5B6380]">
            Aménagements possibles avec notre référent handicap : {handicap}.
          </p>
        </SectionCard>
        <SectionCard kicker="Votre formateur" className="p-5 sm:p-6">
          {trainerName ? (
            <>
              <p className="text-[18px] font-extrabold text-[#0E1230]">{trainerName}</p>
              {trainerHeadline ? (
                <p className="mt-2 text-[15px] text-[#5B6380]">{trainerHeadline}</p>
              ) : null}
            </>
          ) : (
            <p className="text-[15px] text-[#5B6380]">Formateur communiqué à la confirmation.</p>
          )}
        </SectionCard>
      </div>

      <StepBanner
        current={accepted ? 3 : 2}
        acceptSlot={
          canAccept ? (
            <button
              type="button"
              onClick={() => setAcceptOpen(true)}
              className="inline-flex items-center rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#0E1230] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Accepter la proposition →
            </button>
          ) : null
        }
      />

      <Sheet open={programOpen} onOpenChange={setProgramOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto bg-white sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Programme détaillé</SheetTitle>
            <SheetDescription>
              Version complète conservée pour le dossier Qualiopi.
            </SheetDescription>
          </SheetHeader>
          <ol className="space-y-4 px-4 pb-8">
            {structure.map((section, sIdx) => (
              <li key={section.id}>
                <p className="font-extrabold text-[#0E1230]">
                  {sIdx + 1}. {section.title}
                </p>
                {section.description ? (
                  <p className="mt-1 text-sm text-[#5B6380]">{section.description}</p>
                ) : null}
                <ul className="mt-2 space-y-1 text-sm text-[#5B6380]">
                  {section.chapters.map((chapter, cIdx) => (
                    <li key={chapter.id}>
                      {sIdx + 1}.{cIdx + 1} {chapter.title}
                      {chapter.subchapters.length ? (
                        <ul className="mt-1 list-disc pl-5">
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
        </SheetContent>
      </Sheet>

      {requestOpen ? (
        <Modal title="Demander une modification" onClose={() => setRequestOpen(false)}>
          <p className="text-[15px] text-[#5B6380]">
            Décrivez ce que vous souhaitez ajuster. Byound mettra à jour la fiche puis vous la
            reproposera.
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            className="mt-3 w-full rounded-2xl border border-black/10 px-3 py-2 text-[15px] text-[#0E1230] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6E5BFF]"
            placeholder="Ex. allonger la durée, ajouter un module…"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void submitChangeRequest()}
              className="rounded-full bg-[#0E1230] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-50"
            >
              {saving ? "Envoi…" : "Envoyer"}
            </button>
            <button type="button" onClick={() => setRequestOpen(false)} className="rounded-full px-4 py-2 text-sm text-[#5B6380]">
              Annuler
            </button>
          </div>
        </Modal>
      ) : null}

      {acceptOpen ? (
        <Modal title="Accepter cette proposition ?" onClose={() => setAcceptOpen(false)}>
          <p className="text-[15px] text-[#5B6380]">
            Vous confirmez le programme « {course.title} ». Cette acceptation n’a pas valeur de
            devis. Byound vous enverra ensuite un devis : seul ce document fait foi, puis la
            convention.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void acceptProposal()}
              className="rounded-full bg-[#0E1230] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-50"
            >
              {saving ? "Validation…" : "Oui, j’accepte"}
            </button>
            <button type="button" onClick={() => setAcceptOpen(false)} className="rounded-full px-4 py-2 text-sm text-[#5B6380]">
              Annuler
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
