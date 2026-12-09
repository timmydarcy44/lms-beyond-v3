"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { FormationProposal } from "@/lib/expert/formation-proposals";
import {
  outcomeLevelLabel,
  PROPOSAL_ATTESTATION_LABEL,
  PROPOSAL_BADGE_SETUP_EUR,
} from "@/lib/expert/proposal-pedagogy";
import { pedagogicalModalityLabel } from "@/lib/training-courses/qualiopi-fiche";

const STATUS: Record<FormationProposal["status"], string> = {
  pending: "En attente",
  approved: "Validée",
  rejected: "Refusée",
};

const STATUS_CLASS: Record<FormationProposal["status"], string> = {
  pending: "bg-[#F6E7C8] text-[#7A5410]",
  approved: "bg-[#DDF6EA] text-[#0C6B45]",
  rejected: "bg-[#FDE4E4] text-[#9B2C2C]",
};

function linesOf(value: string) {
  return value
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^[-*•]\s*/, "").replace(/^#{1,3}\s*/, "").trim())
    .filter(Boolean);
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={index} className="font-semibold text-[#10233F]">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function Prose({ value }: { value: string }) {
  return (
    <div className="space-y-3">
      {linesOf(value).map((line, index) => (
        <p key={index}>
          <Inline text={line} />
        </p>
      ))}
    </div>
  );
}

function BulletList({ value }: { value: string }) {
  const lines = linesOf(value);
  if (lines.length < 2) return <Prose value={value} />;
  return (
    <ul className="space-y-2.5">
      {lines.map((line, index) => (
        <li key={index} className="flex gap-3">
          <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#6E5BFF]" />
          <span>
            <Inline text={line} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-[#F6F8FC] px-4 py-4">
      <h4 className="text-sm font-semibold text-[#10233F]">{label}</h4>
      <div className="mt-3 text-sm leading-relaxed text-[#3C4C68]">{children}</div>
    </section>
  );
}

function chips(value: string) {
  return linesOf(value)
    .flatMap((line) => line.split(","))
    .map((item) => item.trim())
    .filter(Boolean);
}

function AiBlock({ proposal, busy, onRefresh }: { proposal: FormationProposal; busy: boolean; onRefresh: () => void }) {
  const review = proposal.aiReview;
  return (
    <section className="rounded-2xl border border-[#DDD6FF] bg-[#F4F1FF] px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="text-sm font-semibold text-[#10233F]">Avis Byound AI</h4>
        <button type="button" disabled={busy} onClick={onRefresh} className="text-xs font-semibold text-[#4B3BD1] disabled:opacity-60">
          {busy ? "Analyse…" : review ? "Relancer" : "Analyser"}
        </button>
      </div>
      {review ? (
        <>
          <p className="mt-2 text-sm font-extrabold text-[#10233F]">
            {review.interesting ? "Intéressante pour Byound" : "Peu prioritaire"} · {review.score}/5
            {review.catalogFit ? " · catalogue possible" : ""}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#3C4C68]">{review.verdict}</p>
          {review.remarks.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-[#3C4C68]">
              {review.remarks.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {review.improvements.length ? (
            <>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#4B3BD1]">Améliorations</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-[#3C4C68]">
                {review.improvements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      ) : (
        <p className="mt-2 text-sm text-[#3C4C68]">Pas encore d’analyse. Lancez-la pour aider la décision.</p>
      )}
    </section>
  );
}

function FormationSheet({
  proposal,
  busy,
  addToCatalog,
  onAddToCatalog,
  onClose,
  onDecide,
  onAi,
}: {
  proposal: FormationProposal;
  busy: boolean;
  addToCatalog: boolean;
  onAddToCatalog: (value: boolean) => void;
  onClose: () => void;
  onDecide: (action: "approve" | "reject" | "catalog") => void;
  onAi: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const publics = chips(proposal.audience);
  const price = proposal.priceEur != null ? `${proposal.priceEur.toLocaleString("fr-FR")} €` : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-[#050914]/75 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      role="presentation"
      onClick={onClose}
    >
      <article
        role="dialog"
        aria-modal="true"
        aria-labelledby="formation-proposal-title"
        className="flex max-h-[min(92vh,880px)] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-white text-[#10233F] shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#E6EAF2] px-5 py-5 sm:px-7">
          <div className="min-w-0">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[proposal.status]}`}>
              {STATUS[proposal.status]}
            </span>
            <h3 id="formation-proposal-title" className="mt-3 text-2xl font-extrabold tracking-tight sm:text-[28px]">
              {proposal.title}
            </h3>
            {price ? (
              <p className="mt-2 text-lg font-semibold text-[#10233F]">
                {proposal.durationLabel ? `${proposal.durationLabel} · ` : ""}
                {price}
              </p>
            ) : null}
            {proposal.formats.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {proposal.formats.map((format) => (
                  <span key={format} className="rounded-full bg-[#EEEBFF] px-3 py-1 text-xs font-semibold text-[#4B3BD1]">
                    {format}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full bg-[#10233F] px-4 py-2 text-sm font-semibold text-white"
          >
            Fermer
          </button>
        </header>
        <div className="space-y-4 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <AiBlock proposal={proposal} busy={busy} onRefresh={onAi} />
          {proposal.pedagogy.recognition === "badge_request" ? (
            <Section label="Open Badge demandé">
              <p>
                L’expert demande un Open Badge Byound ({PROPOSAL_BADGE_SETUP_EUR} € HT). La fiche publique reste sur «{" "}
                {PROPOSAL_ATTESTATION_LABEL} » tant que le badge n’est pas créé.
              </p>
            </Section>
          ) : null}
          {proposal.pedagogy.outcomeLevel || proposal.pedagogy.skills.some((row) => row.skill) ? (
            <Section label="Compétences et niveau">
              {proposal.pedagogy.outcomeLevel ? (
                <p className="mb-3">Niveau en fin de formation : {outcomeLevelLabel(proposal.pedagogy.outcomeLevel)}</p>
              ) : null}
              <ul className="space-y-2">
                {proposal.pedagogy.skills
                  .filter((row) => row.skill)
                  .map((row) => (
                    <li key={row.skill}>
                      {row.skill} · {row.level}/5 · {row.evaluation}
                    </li>
                  ))}
              </ul>
            </Section>
          ) : null}
          {proposal.pedagogy.pedagogicalModality || proposal.pedagogy.methods.length ? (
            <Section label="Modalités pédagogiques">
              {proposal.pedagogy.pedagogicalModality ? (
                <p>{pedagogicalModalityLabel(proposal.pedagogy.pedagogicalModality)}</p>
              ) : null}
              {proposal.pedagogy.pedagogicalModalityDetail ? (
                <p className="mt-2">{proposal.pedagogy.pedagogicalModalityDetail}</p>
              ) : null}
              {proposal.pedagogy.methods.length ? (
                <p className="mt-2">{proposal.pedagogy.methods.join(" · ")}</p>
              ) : null}
            </Section>
          ) : null}
          {proposal.presentation.trim() ? (
            <Section label="Description">
              <Prose value={proposal.presentation} />
            </Section>
          ) : null}
          {proposal.objectives.trim() ? (
            <Section label="Objectifs pédagogiques">
              <BulletList value={proposal.objectives} />
            </Section>
          ) : null}
          {proposal.prerequisites.trim() ? (
            <Section label="Prérequis">
              <BulletList value={proposal.prerequisites} />
            </Section>
          ) : null}
          {publics.length ? (
            <Section label="Publics">
              <div className="flex flex-wrap gap-2">
                {publics.map((item) => (
                  <span key={item} className="rounded-full border border-[#E1E6F0] bg-white px-3 py-1 text-xs font-semibold text-[#10233F]">
                    {item}
                  </span>
                ))}
              </div>
            </Section>
          ) : null}
          {proposal.program.length ? (
            <Section label="Programme">
              <ul className="space-y-3">
                {proposal.program.map((section, index) => (
                  <li key={section.id}>
                    <p className="font-semibold text-[#10233F]">
                      {index + 1}. {section.title}
                    </p>
                    {section.chapters.map((chapter) => (
                      <div key={chapter.id} className="mt-1 pl-3">
                        <p>{chapter.title}</p>
                        <ul className="mt-1 list-disc pl-5">
                          {chapter.subchapters.map((sub) => (
                            <li key={sub.id}>{sub.title}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
            </Section>
          ) : proposal.content.trim() ? (
            <Section label="Contenu">
              <BulletList value={proposal.content} />
            </Section>
          ) : null}
        </div>
        {proposal.status === "pending" || (proposal.status === "approved" && !proposal.catalogCourseId) ? (
          <footer className="flex flex-col gap-3 border-t border-[#E6EAF2] px-5 py-4 sm:px-7">
            {proposal.status === "pending" || (proposal.status === "approved" && !proposal.catalogCourseId) ? (
              <label className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <input type="checkbox" checked={addToCatalog} onChange={(event) => onAddToCatalog(event.target.checked)} />
                Intégrer dans notre catalogue
              </label>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
            {proposal.status === "pending" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecide("reject")}
                className="rounded-full border border-[#D5DCE8] px-4 py-2 text-sm font-semibold text-[#10233F] disabled:opacity-60"
              >
                Refuser
              </button>
            ) : null}
            {proposal.status === "pending" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecide("approve")}
                className="rounded-full bg-[#10233F] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? "…" : "Valider la formation"}
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecide("catalog")}
                className="rounded-full bg-[#10233F] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? "…" : "Ajouter au catalogue"}
              </button>
            )}
            </div>
          </footer>
        ) : null}
      </article>
    </div>,
    document.body,
  );
}

export function ExpertFormationProposals({ proposals }: { proposals: FormationProposal[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<FormationProposal | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [addToCatalog, setAddToCatalog] = useState(false);

  const [catalogPick, setCatalogPick] = useState<Record<string, boolean>>({});

  const decide = async (id: string, action: "approve" | "reject" | "catalog", catalog = addToCatalog) => {
    setBusy(id);
    try {
      const res = await fetch(`/api/super/formation-proposals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, addToCatalog: action === "approve" ? catalog : undefined }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Décision impossible.");
      toast.success(
        action === "approve"
          ? catalog
            ? "Formation validée et ajoutée au catalogue."
            : "Formation validée."
          : action === "catalog"
            ? "Ajoutée au catalogue entreprises."
            : "Proposition refusée.",
      );
      setOpen(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Décision impossible.");
    } finally {
      setBusy(null);
    }
  };

  const runAi = async (id: string) => {
    setBusy(id);
    try {
      const res = await fetch(`/api/super/formation-proposals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ai" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Analyse impossible.");
      setOpen((current) => (current && current.id === id ? { ...current, aiReview: json.aiReview ?? current.aiReview } : current));
      if (json.aiReview?.catalogFit) setAddToCatalog(true);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Analyse impossible.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rounded-[28px] border border-[#1A2340] bg-[#111831]">
      <div className="border-b border-[#1A2340] px-6 py-5">
        <h2 className="text-[18px] font-extrabold text-white">Propositions de formation</h2>
      </div>
      <div className="p-6">
        {proposals.length === 0 ? (
          <p className="text-sm text-[#9AA3BD]">Aucune proposition de formation.</p>
        ) : (
          <ul className="space-y-3">
            {proposals.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1A2340] bg-[#0B1122] px-4 py-3">
                <div>
                  <p className="text-sm font-extrabold text-white">{item.title}</p>
                  <p className="mt-1 text-xs text-[#9AA3BD]">
                    {STATUS[item.status]}
                    {item.durationLabel ? ` · ${item.durationLabel}` : ""}
                    {item.priceEur != null ? ` · ${item.priceEur.toLocaleString("fr-FR")} €` : ""}
                    {item.aiReview
                      ? ` · IA ${item.aiReview.score}/5${item.aiReview.interesting ? " · intéressant" : ""}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.status === "pending" ? (
                    <>
                      <label className="flex items-center gap-2 text-xs font-semibold text-white">
                        <input
                          type="checkbox"
                          checked={catalogPick[item.id] ?? Boolean(item.aiReview?.catalogFit)}
                          onChange={(event) => setCatalogPick((current) => ({ ...current, [item.id]: event.target.checked }))}
                        />
                        Catalogue
                      </label>
                      <button
                        type="button"
                        disabled={busy === item.id}
                        onClick={() =>
                          void decide(item.id, "approve", catalogPick[item.id] ?? Boolean(item.aiReview?.catalogFit))
                        }
                        className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#07080B] disabled:opacity-60"
                      >
                        {busy === item.id ? "…" : "Valider"}
                      </button>
                    </>
                  ) : null}
                  {item.status === "approved" ? (
                    item.catalogCourseId ? (
                      <span className="rounded-full bg-[#DDF6EA] px-4 py-2 text-sm font-semibold text-[#0C6B45]">Au catalogue</span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy === item.id}
                        onClick={() => void decide(item.id, "catalog")}
                        className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#07080B] disabled:opacity-60"
                      >
                        {busy === item.id ? "…" : "Ajouter au catalogue"}
                      </button>
                    )
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setAddToCatalog(Boolean(item.aiReview?.catalogFit) && !item.catalogCourseId);
                      setOpen(item);
                    }}
                    className="rounded-full bg-[#07080B] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Voir la formation
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {open ? (
        <FormationSheet
          proposal={open}
          busy={busy === open.id}
          addToCatalog={addToCatalog}
          onAddToCatalog={setAddToCatalog}
          onClose={() => setOpen(null)}
          onDecide={(action) => void decide(open.id, action)}
          onAi={() => void runAi(open.id)}
        />
      ) : null}
    </section>
  );
}
