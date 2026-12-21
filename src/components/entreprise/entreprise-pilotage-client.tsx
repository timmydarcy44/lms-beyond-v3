"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Info, Plus, X } from "lucide-react";
import { AvecByoundTabs } from "@/components/entreprise/avec-byound-tabs";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import { filterRealEntrepriseEmployees } from "@/lib/entreprise/demo-employee-id";
import {
  actionMatchesFilter,
  emptyPdcCockpit,
  PDC_COLORS,
  type PdcActionStatus,
  type PdcCockpit,
  type PdcCockpitAction,
  type PdcCockpitFilter,
  type PdcFunding,
} from "@/lib/entreprise/pdc-cockpit";
import { formatEuro } from "@/lib/money/format-euro";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const ANIM_KEY = "byound.pdc-cockpit.animated";

function employeeLabel(row: { first_name: string | null; last_name: string | null; email: string | null }) {
  const name = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
  return name || row.email || "Collaborateur";
}

function motionAllowed() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (document.documentElement.getAttribute("data-neuro") === "on") return false;
  return true;
}

function statusLabel(status: PdcActionStatus) {
  if (status === "realized_invoiced") return "Réalisée · facturée";
  if (status === "realized") return "Réalisée";
  if (status === "planned_engaged") return "Planifiée · engagée";
  return "Planifiée";
}

function statusColor(status: PdcActionStatus) {
  if (status === "realized_invoiced" || status === "realized") return "#3DDC97";
  if (status === "planned_engaged") return "#F5B544";
  return "#8B91A7";
}

function fundingLabel(funding: PdcFunding) {
  if (funding === "opco") return "OPCO";
  if (funding === "other") return "Autre";
  return "PDC";
}

function formatDate(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fr-FR");
}

function eurosInputFromCents(cents: number) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(cents / 100);
}

type PilotageEmployee = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
};

export function EntreprisePilotageClient({
  initial,
  apiPath = "/api/dashboard/entreprise/pilotage",
  employees: employeesProp,
  variant = "embed",
}: {
  initial?: PdcCockpit | null;
  apiPath?: string;
  employees?: PilotageEmployee[];
  variant?: "page" | "embed";
}) {
  const overview = useOptionalEnterpriseOverviewContext();
  const router = useRouter();
  const search = useSearchParams();
  const employees = useMemo(
    () => filterRealEntrepriseEmployees(employeesProp ?? overview?.data?.employees ?? []),
    [overview?.data?.employees, employeesProp],
  );
  const [snapshot, setSnapshot] = useState<PdcCockpit>(initial ?? emptyPdcCockpit(new Date().getFullYear()));
  const [budget, setBudget] = useState(
    initial?.hasEnvelope ? eurosInputFromCents(initial.budgetCents) : "",
  );
  const [loading, setLoading] = useState(!initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [filter, setFilter] = useState<PdcCockpitFilter>("all");
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<PdcCockpitAction | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [funding, setFunding] = useState<"pdc" | "opco" | "other">("pdc");
  const [organism, setOrganism] = useState("");
  const [durationHours, setDurationHours] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (!initial) return;
    setSnapshot(initial);
    setBudget(initial.hasEnvelope ? eurosInputFromCents(initial.budgetCents) : "");
  }, [initial]);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    const year = Number(search?.get("annee")) || new Date().getFullYear();
    void (async () => {
      setLoading(true);
      try {
        const res = await fetch(`${apiPath}?year=${year}`);
        const json = (await res.json()) as PdcCockpit & { error?: string };
        if (cancelled) return;
        if (!res.ok) throw new Error(json.error || "Chargement impossible");
        setSnapshot(json);
        setBudget(json.hasEnvelope ? eurosInputFromCents(json.budgetCents) : "");
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Chargement impossible");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiPath, initial, search]);

  function goYear(next: number) {
    if (variant === "page") {
      router.push(`/dashboard/entreprise/pilotage?annee=${next}`);
      return;
    }
    setLoading(true);
    void fetch(`${apiPath}?year=${next}`)
      .then(async (res) => {
        const json = (await res.json()) as PdcCockpit & { error?: string };
        if (!res.ok) throw new Error(json.error || "Chargement impossible");
        setSnapshot(json);
        setBudget(json.hasEnvelope ? eurosInputFromCents(json.budgetCents) : "");
        setPage(0);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Chargement impossible"))
      .finally(() => setLoading(false));
  }

  async function saveBudget() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(apiPath, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: snapshot.year, amount_euros: budget }),
      });
      const json = (await res.json()) as PdcCockpit & { error?: string };
      if (!res.ok) throw new Error(json.error || "Enregistrement impossible");
      setSnapshot(json);
      setBudget(eurosInputFromCents(json.budgetCents));
      setEditingBudget(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  async function addExternal() {
    setSaving(true);
    setError(null);
    try {
      const participants = employees
        .filter((emp) => selected.includes(emp.id))
        .map((emp) => ({ id: emp.id, name: employeeLabel(emp) }));
      const res = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: snapshot.year,
          title,
          amount_euros: amount,
          funding,
          participants,
          organism,
          duration_hours: durationHours,
          scheduled_at: scheduledAt,
        }),
      });
      const json = (await res.json()) as PdcCockpit & { error?: string };
      if (!res.ok) throw new Error(json.error || "Ajout impossible");
      setSnapshot(json);
      setOpen(false);
      setTitle("");
      setAmount("");
      setFunding("pdc");
      setOrganism("");
      setDurationHours("");
      setScheduledAt("");
      setSelected([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ajout impossible");
    } finally {
      setSaving(false);
    }
  }

  const filtered = snapshot.actions.filter((action) => actionMatchesFilter(action, filter));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const readOnly = snapshot.readOnly;
  const showKpis = snapshot.hasEnvelope;
  const showTable = snapshot.hasEnvelope || snapshot.actions.length > 0;
  const emptyActionsCta = snapshot.hasEnvelope && snapshot.actions.length === 0;

  function exportCsv() {
    const header = ["Formation", "Date", "Financement", "Statut", "Participants", "Montant HT"];
    const lines = [
      header.join(";"),
      ...filtered.map((action) =>
        [
          `"${action.title.replace(/"/g, '""')}"`,
          formatDate(action.date),
          fundingLabel(action.funding),
          statusLabel(action.status),
          String(action.participantCount),
          formatEuro(action.amountCents),
        ].join(";"),
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `actions-formation-${snapshot.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {variant === "page" ? (
        <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Avec Byound</p>
            <h1 className="mt-2 text-[40px] font-extrabold leading-none tracking-tight">
              Pilotage du plan de formation
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <AvecByoundTabs compact className="mb-0" />
            <YearSelect years={snapshot.availableYears} year={snapshot.year} onChange={goYear} />
          </div>
        </header>
      ) : (
        <div className="flex justify-end">
          <YearSelect years={snapshot.availableYears} year={snapshot.year} onChange={goYear} />
        </div>
      )}
      {loading ? <p className="text-sm text-white/50">Chargement du plan de formation…</p> : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      {!snapshot.hasEnvelope ? (
        <EmptyEnvelopeCard
          year={snapshot.year}
          budget={budget}
          setBudget={setBudget}
          saving={saving}
          readOnly={readOnly}
          onSave={() => void saveBudget()}
        />
      ) : (
        <div className="flex flex-col gap-4 min-[1280px]:flex-row">
          <div className="min-w-0 min-[1280px]:flex-[1.35]">
            <SoldeHero
              snapshot={snapshot}
              budget={budget}
              setBudget={setBudget}
              editing={editingBudget}
              setEditing={setEditingBudget}
              saving={saving}
              readOnly={readOnly}
              onSave={() => void saveBudget()}
            />
          </div>
          <div className="w-full min-[1280px]:w-[330px] min-[1280px]:shrink-0">
            <FundingDonut snapshot={snapshot} />
          </div>
        </div>
      )}

      {showKpis ? <KpiRow snapshot={snapshot} /> : null}
      {snapshot.chart ? <ConsumptionChart chart={snapshot.chart} /> : null}

      {emptyActionsCta ? (
        <section className="rounded-[28px] border border-white/10 bg-white/[0.04] px-6 py-10 text-center">
          <p className="text-lg font-extrabold">Ajoutez vos formations hors Byound pour un suivi complet</p>
          {!readOnly ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#0B1220]"
            >
              <Plus className="h-4 w-4" />
              Formation hors Byound
            </button>
          ) : null}
        </section>
      ) : showTable ? (
        <ActionsTable
          year={snapshot.year}
          filter={filter}
          onFilter={(value) => {
            setFilter(value);
            setPage(0);
          }}
          rows={rows}
          total={filtered.length}
          page={page}
          pages={pages}
          onPage={setPage}
          readOnly={readOnly}
          onAdd={() => setOpen(true)}
          onExport={exportCsv}
          onOpen={setDetail}
        />
      ) : null}

      {open ? (
        <ExternalForm
          employees={employees}
          title={title}
          setTitle={setTitle}
          amount={amount}
          setAmount={setAmount}
          funding={funding}
          setFunding={setFunding}
          organism={organism}
          setOrganism={setOrganism}
          durationHours={durationHours}
          setDurationHours={setDurationHours}
          scheduledAt={scheduledAt}
          setScheduledAt={setScheduledAt}
          selected={selected}
          setSelected={setSelected}
          saving={saving}
          onClose={() => setOpen(false)}
          onSave={() => void addExternal()}
        />
      ) : null}

      {detail ? <ActionDrawer action={detail} onClose={() => setDetail(null)} /> : null}
    </div>
  );
}

function YearSelect({
  years,
  year,
  onChange,
  className,
}: {
  years: number[];
  year: number;
  onChange: (year: number) => void;
  className?: string;
}) {
  return (
    <label className={cn("relative inline-flex items-center", className)}>
      <span className="sr-only">Année du plan de formation</span>
      <select
        value={year}
        onChange={(e) => onChange(Number(e.target.value))}
        className="appearance-none rounded-full border border-white/12 bg-white/[0.06] py-2 pl-4 pr-9 text-sm font-bold text-white outline-none"
      >
        {years.map((value) => (
          <option key={value} value={value} className="text-black">
            {value}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-white/55" />
    </label>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <span className="inline-flex" title={text}>
      <Info className="h-3.5 w-3.5 text-white/45" aria-label={text} />
    </span>
  );
}

function EuroField({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        aria-label={ariaLabel}
        className="w-full rounded-2xl border border-white/15 bg-black/20 py-3 pl-4 pr-10 text-lg font-bold outline-none focus:border-[#8B6CFF]"
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-white/55">
        €
      </span>
    </div>
  );
}

function EmptyEnvelopeCard({
  year,
  budget,
  setBudget,
  saving,
  readOnly,
  onSave,
}: {
  year: number;
  budget: string;
  setBudget: (value: string) => void;
  saving: boolean;
  readOnly: boolean;
  onSave: () => void;
}) {
  return (
    <section
      className="rounded-[28px] p-7 text-white"
      style={{
        background:
          "radial-gradient(120% 80% at 85% -10%, #A08BFF66, transparent 50%), linear-gradient(160deg,#6E4BFF,#4B2FD6 55%,#2E1C9E)",
      }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">Solde PDC {year}</p>
      <h2 className="mt-3 text-[28px] font-extrabold leading-tight">Saisissez votre enveloppe PDC {year}</h2>
      <p className="mt-2 max-w-xl text-sm text-white/75">
        Byound suivra automatiquement ce qui est consommé et engagé.
      </p>
      {!readOnly ? (
        <div className="mt-6 flex max-w-md flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <EuroField value={budget} onChange={setBudget} ariaLabel="Montant de l’enveloppe PDC" />
          </div>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#2E1C9E] disabled:opacity-60"
          >
            Enregistrer l’enveloppe
          </button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-white/70">Lecture seule — l’enveloppe n’est pas encore saisie.</p>
      )}
    </section>
  );
}

function SoldeHero({
  snapshot,
  budget,
  setBudget,
  editing,
  setEditing,
  saving,
  readOnly,
  onSave,
}: {
  snapshot: PdcCockpit;
  budget: string;
  setBudget: (value: string) => void;
  editing: boolean;
  setEditing: (value: boolean) => void;
  saving: boolean;
  readOnly: boolean;
  onSave: () => void;
}) {
  const over = snapshot.overspendCents > 0;
  const total = Math.max(snapshot.budgetCents, 1);
  const consumedPct = Math.min(100, (snapshot.consumedPdcCents / total) * 100);
  const engagedPct = Math.min(100 - consumedPct, (snapshot.engagedPdcCents / total) * 100);
  const [display, setDisplay] = useState(snapshot.availableCents);
  const [gauge, setGauge] = useState(1);

  useEffect(() => {
    const key = `${ANIM_KEY}.${snapshot.year}`;
    const already = typeof sessionStorage !== "undefined" && sessionStorage.getItem(key) === "1";
    if (!motionAllowed() || already) {
      setDisplay(snapshot.availableCents);
      setGauge(1);
      return;
    }
    sessionStorage.setItem(key, "1");
    const start = performance.now();
    const from = 0;
    const to = snapshot.availableCents;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 500);
      setDisplay(Math.round(from + (to - from) * t));
      setGauge(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [snapshot.availableCents, snapshot.year]);

  return (
    <section
      className="relative overflow-hidden rounded-[28px] p-7 text-white"
      style={{
        background:
          "radial-gradient(90% 70% at 92% -20%, #A08BFF88, transparent 46%), linear-gradient(160deg,#6E4BFF,#4B2FD6 55%,#2E1C9E)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">
          Solde PDC {snapshot.year}
        </p>
        {readOnly ? (
          <span className="rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold">
            Enveloppe {formatEuro(snapshot.budgetCents)}
          </span>
        ) : editing ? (
          <div className="flex items-center gap-2">
            <div className="w-36">
              <EuroField value={budget} onChange={setBudget} ariaLabel="Modifier l’enveloppe" />
            </div>
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="rounded-full bg-white px-3 py-2 text-xs font-extrabold text-[#2E1C9E]"
            >
              Enregistrer
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold hover:bg-white/25"
          >
            Enveloppe {formatEuro(snapshot.budgetCents)} · Modifier
          </button>
        )}
      </div>
      <p
        className={cn("mt-4 font-extrabold tracking-tight", over ? "text-[#FF8A8A]" : "text-white")}
        style={{ fontSize: 60, lineHeight: 1 }}
      >
        {formatEuro(over ? snapshot.availableCents : display)}
      </p>
      <p className="mt-1 text-lg font-semibold text-white/85">
        {over ? `dépassement de ${formatEuro(snapshot.overspendCents)}` : "disponibles"}
      </p>
      <div className="relative mt-6 h-[14px] overflow-hidden rounded-full bg-white/15">
        {over ? (
          <>
            <div className="h-full w-full bg-white" />
            <div className="absolute inset-y-0 right-0 w-[3px] bg-[#FF8A8A]" />
          </>
        ) : (
          <div className="flex h-full" style={{ width: `${100 * gauge}%` }}>
            <div className="h-full bg-white" style={{ width: `${consumedPct}%` }} />
            <div
              className="h-full"
              style={{
                width: `${engagedPct}%`,
                backgroundImage:
                  "repeating-linear-gradient(135deg, rgba(255,255,255,.95) 0 6px, rgba(255,255,255,.35) 6px 12px)",
              }}
            />
          </div>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-[12.5px] text-white/80">
        <div>
          <dt className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white" /> Consommé (facturé)
          </dt>
          <dd className="mt-1 font-bold text-white">{formatEuro(snapshot.consumedPdcCents)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/50" /> Engagé (devis signés)
            <Tip text="Devis ou convention signés, pas encore facturés. Ce montant est dérivé, il n’est pas une colonne séparée en base." />
          </dt>
          <dd className="mt-1 font-bold text-white">{formatEuro(snapshot.engagedPdcCents)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/20" /> Disponible
          </dt>
          <dd className="mt-1 font-bold text-white">{formatEuro(snapshot.availableCents)}</dd>
        </div>
      </dl>
      {editing && snapshot.budgetHistory.length > 0 ? (
        <ul className="mt-4 space-y-1 text-xs text-white/70">
          {snapshot.budgetHistory.map((entry, index) => (
            <li key={`${entry.createdAt}-${index}`}>
              {formatEuro(entry.amountCents)}
              {entry.actorName ? ` · ${entry.actorName}` : ""}
              {` · ${formatDate(entry.createdAt)}`}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function FundingDonut({ snapshot }: { snapshot: PdcCockpit }) {
  const slices = snapshot.fundingSlices;
  const total = Math.max(snapshot.investedCents, 1);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <section className="h-full rounded-[28px] border border-white/10 bg-[#14121f] p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
          Financement des formations
        </p>
        <Tip text="Montants HT des actions de l’année. Les financements OPCO ne diminuent pas l’enveloppe PDC." />
      </div>
      <div className="mt-3 flex items-center gap-4">
        <svg viewBox="0 0 140 140" className="h-[132px] w-[132px] shrink-0" aria-hidden>
          <circle cx="70" cy="70" r={r} fill="none" stroke="#ffffff12" strokeWidth="18" />
          {slices.length === 0 ? null : slices.length === 1 ? (
            <circle cx="70" cy="70" r={r} fill="none" stroke={PDC_COLORS[slices[0].key]} strokeWidth="18" />
          ) : (
            slices.map((slice) => {
              const len = (slice.cents / total) * c;
              const el = (
                <circle
                  key={slice.key}
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  stroke={PDC_COLORS[slice.key]}
                  strokeWidth="18"
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 70 70)"
                />
              );
              offset += len;
              return el;
            })
          )}
          <text x="70" y="66" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800">
            {formatEuro(snapshot.investedCents).replace(" €", "")}
          </text>
          <text x="70" y="84" textAnchor="middle" fill="#9aa3bd" fontSize="10" fontWeight="600">
            investis
          </text>
        </svg>
        <ul className="min-w-0 space-y-2 text-[12.5px]">
          {slices.map((slice) => (
            <li key={slice.key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-white/70">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PDC_COLORS[slice.key] }} />
                {slice.key === "pdc" ? "PDC" : slice.key === "opco" ? "OPCO" : "Autres"}
              </span>
              <span className="font-bold text-white">{formatEuro(slice.cents)}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-[11px] leading-4 text-white/40">
        Les financements OPCO ne diminuent pas l’enveloppe PDC.
      </p>
    </section>
  );
}

function KpiRow({ snapshot }: { snapshot: PdcCockpit }) {
  const tiles = [
    snapshot.kpis.realizedCount != null
      ? {
          color: "#3DDC97",
          kicker: "Formations réalisées",
          value: String(snapshot.kpis.realizedCount),
          sub:
            snapshot.kpis.realizedPdcCount != null
              ? `dont ${snapshot.kpis.realizedPdcCount} financées par le PDC`
              : null,
        }
      : null,
    snapshot.kpis.trainedCount != null
      ? {
          color: "#8B6CFF",
          kicker: "Salariés formés",
          value: String(snapshot.kpis.trainedCount),
          sub:
            snapshot.kpis.trainedPercent != null
              ? `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(snapshot.kpis.trainedPercent)} % de l’effectif`
              : null,
        }
      : null,
    snapshot.kpis.hours != null
      ? {
          color: "#6EA8FF",
          kicker: "Heures de formation",
          value: `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(snapshot.kpis.hours)} h`,
          sub:
            snapshot.kpis.hoursPerTrained != null
              ? `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(snapshot.kpis.hoursPerTrained)} h par salarié formé`
              : null,
        }
      : null,
    snapshot.kpis.averageCostCents != null
      ? {
          color: "#F5B544",
          kicker: "Coût moyen",
          value: formatEuro(snapshot.kpis.averageCostCents),
          sub: "par salarié formé",
        }
      : null,
  ].filter(Boolean) as Array<{ color: string; kicker: string; value: string; sub: string | null }>;
  if (!tiles.length) return null;
  return (
    <div className="grid grid-cols-1 gap-3.5 min-[760px]:grid-cols-2 min-[1280px]:grid-cols-4">
      {tiles.map((tile) => (
        <article key={tile.kicker} className="rounded-[22px] border border-white/10 bg-[#14121f] px-4 py-4">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
            <span className="h-2 w-2 rounded-full" style={{ background: tile.color }} />
            {tile.kicker}
          </p>
          <p className="mt-2 text-[26px] font-extrabold leading-none">{tile.value}</p>
          {tile.sub ? <p className="mt-2 text-[12.5px] text-white/45">{tile.sub}</p> : null}
        </article>
      ))}
    </div>
  );
}

function ConsumptionChart({ chart }: { chart: NonNullable<PdcCockpit["chart"]> }) {
  const width = 920;
  const height = 240;
  const pad = { l: 12, r: 56, t: 24, b: 28 };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const maxVal = Math.max(
    chart.envelopeCents,
    ...chart.months.map((m) => Math.max(m.consumedCumulative, m.projectedCumulative)),
    1,
  );
  const x = (month: number) => pad.l + (month / 11) * innerW;
  const y = (cents: number) => pad.t + innerH - (cents / maxVal) * innerH;
  const solid = chart.months.filter((m) => m.month <= chart.currentMonth);
  const dashed = chart.months.filter((m) => m.month >= chart.currentMonth);
  const line = (points: Array<{ month: number; value: number }>) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(p.month)} ${y(p.value)}`).join(" ");
  const area =
    line(solid.map((m) => ({ month: m.month, value: m.consumedCumulative }))) +
    ` L ${x(chart.currentMonth)} ${y(0)} L ${x(0)} ${y(0)} Z`;
  const envY = y(chart.envelopeCents);
  const envLabelLeft = envY < 40;
  const [hover, setHover] = useState<number | null>(null);
  const [dash, setDash] = useState(0);

  useEffect(() => {
    if (!motionAllowed()) {
      setDash(1);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      setDash(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section className="rounded-[28px] border border-white/10 bg-[#14121f] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold">Consommation cumulée de l’enveloppe</h2>
        <p className="text-[11px] text-white/40">
          <span className="text-[#8B6CFF]">— Consommé</span>
          {"  "}
          <span className="text-white/50">· · Engagé à venir</span>
          {"  "}
          <span className="text-[#FF8A8A]">— Enveloppe</span>
        </p>
      </div>
      <div className="relative w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-[240px] w-full" role="img">
          <defs>
            <linearGradient id="pdcArea" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#8B6CFF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#8B6CFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1={pad.l} x2={width - pad.r} y1={envY} y2={envY} stroke="#FF8A8A" strokeWidth="1.5" />
          <text
            x={width - pad.r + 6}
            y={envLabelLeft ? envY + 14 : envY - 6}
            fill="#FF8A8A"
            fontSize="11"
            fontWeight="700"
          >
            {formatEuro(chart.envelopeCents)}
          </text>
          <path d={area} fill="url(#pdcArea)" opacity={dash} />
          <path
            d={line(solid.map((m) => ({ month: m.month, value: m.consumedCumulative })))}
            fill="none"
            stroke="#8B6CFF"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - dash}
          />
          <path
            d={line(dashed.map((m) => ({ month: m.month, value: m.projectedCumulative })))}
            fill="none"
            stroke="#8B6CFF"
            strokeWidth="2"
            strokeDasharray="6 6"
            opacity={0.85}
          />
          <circle
            cx={x(chart.currentMonth)}
            cy={y(solid[solid.length - 1]?.consumedCumulative ?? 0)}
            r="5"
            fill="#fff"
            stroke="#8B6CFF"
            strokeWidth="3"
          />
          {chart.months.map((m) => (
            <rect
              key={m.month}
              x={x(m.month) - innerW / 24}
              y={pad.t}
              width={innerW / 12}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(m.month)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
          {chart.months.map((m) => (
            <text key={`l-${m.month}`} x={x(m.month)} y={height - 6} textAnchor="middle" fill="#8B91A7" fontSize="11">
              {m.label}
            </text>
          ))}
        </svg>
        {hover != null ? (
          <div className="pointer-events-none absolute left-4 top-2 rounded-xl bg-black/80 px-3 py-2 text-xs text-white">
            <p className="font-bold">{chart.months[hover]?.label}</p>
            <p>Consommé cumulé : {formatEuro(chart.months[hover]?.consumedCumulative ?? 0)}</p>
            <p>Engagé du mois : {formatEuro(chart.months[hover]?.engagedMonth ?? 0)}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ActionsTable({
  year,
  filter,
  onFilter,
  rows,
  total,
  page,
  pages,
  onPage,
  readOnly,
  onAdd,
  onExport,
  onOpen,
}: {
  year: number;
  filter: PdcCockpitFilter;
  onFilter: (value: PdcCockpitFilter) => void;
  rows: PdcCockpitAction[];
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  readOnly: boolean;
  onAdd: () => void;
  onExport: () => void;
  onOpen: (action: PdcCockpitAction) => void;
}) {
  const filters: Array<{ id: PdcCockpitFilter; label: string }> = [
    { id: "all", label: "Toutes" },
    { id: "pdc", label: "PDC" },
    { id: "opco", label: "OPCO" },
    { id: "hors_byound", label: "Hors Byound" },
  ];
  return (
    <section className="rounded-[28px] border border-white/10 bg-[#14121f] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-extrabold">Actions de formation {year}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-white/10 p-1">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onFilter(item.id)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[12.5px] font-bold",
                  filter === item.id ? "bg-white text-[#0B1220]" : "text-white/65",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          {!readOnly ? (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12.5px] font-extrabold text-[#0B1220]"
            >
              <Plus className="h-3.5 w-3.5" />
              Formation hors Byound
            </button>
          ) : null}
          <button
            type="button"
            onClick={onExport}
            className="rounded-full border border-white/15 px-3.5 py-2 text-[12.5px] font-bold text-white/80"
          >
            Exporter
          </button>
        </div>
      </div>

      <div className="mt-4 hidden min-[760px]:block">
        <table className="w-full text-left text-sm">
          <thead className="text-[11px] uppercase tracking-[0.12em] text-white/35">
            <tr>
              <th className="pb-3 font-semibold">Formation</th>
              <th className="pb-3 font-semibold">Date</th>
              <th className="pb-3 font-semibold">Financement</th>
              <th className="pb-3 font-semibold">Statut</th>
              <th className="pb-3 font-semibold">Participants</th>
              <th className="pb-3 text-right font-semibold">Montant HT</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((action) => (
              <tr
                key={action.id}
                className="cursor-pointer border-t border-white/8 hover:bg-white/[0.03]"
                onClick={() => onOpen(action)}
              >
                <td className="py-3.5 pr-3">
                  <p className="font-bold">{action.title}</p>
                  <p className="text-[12px] text-white/40">{action.subtitle}</p>
                </td>
                <td className="py-3.5 text-white/70">{formatDate(action.date)}</td>
                <td className="py-3.5">
                  <span
                    className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                    style={{
                      background: `${PDC_COLORS[action.funding]}22`,
                      color: PDC_COLORS[action.funding],
                    }}
                  >
                    {fundingLabel(action.funding)}
                  </span>
                </td>
                <td className="py-3.5">
                  <span className="inline-flex items-center gap-2 text-[12.5px] text-white/80">
                    <span className="h-2 w-2 rounded-full" style={{ background: statusColor(action.status) }} />
                    {statusLabel(action.status)}
                  </span>
                </td>
                <td className="py-3.5 text-white/70">{action.participantCount || ""}</td>
                <td className="py-3.5 text-right font-extrabold">{formatEuro(action.amountCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 space-y-2 min-[760px]:hidden">
        {rows.map((action) => (
          <li key={action.id}>
            <button
              type="button"
              onClick={() => onOpen(action)}
              className="w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left"
            >
              <p className="font-bold">{action.title}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span
                  className="rounded-full px-2 py-0.5 font-bold"
                  style={{ background: `${PDC_COLORS[action.funding]}22`, color: PDC_COLORS[action.funding] }}
                >
                  {fundingLabel(action.funding)}
                </span>
                <span className="text-white/55">{statusLabel(action.status)}</span>
                <span className="font-extrabold">{formatEuro(action.amountCents)}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {pages > 1 ? (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm">
          <button type="button" disabled={page <= 0} onClick={() => onPage(page - 1)} className="text-white/60 disabled:opacity-30">
            Précédent
          </button>
          <span className="text-white/45">
            {page + 1} / {pages} · {total}
          </span>
          <button
            type="button"
            disabled={page >= pages - 1}
            onClick={() => onPage(page + 1)}
            className="text-white/60 disabled:opacity-30"
          >
            Suivant
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ActionDrawer({ action, onClose }: { action: PdcCockpitAction; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" role="dialog" aria-modal="true">
      <button type="button" className="h-full flex-1" aria-label="Fermer" onClick={onClose} />
      <aside className="h-full w-full max-w-md overflow-auto bg-[#12111a] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold">{action.title}</h3>
            <p className="mt-1 text-sm text-white/45">{action.subtitle}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer">
            <X className="h-5 w-5 text-white/50" />
          </button>
        </div>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-white/45">Date</dt>
            <dd>{formatDate(action.date)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/45">Financement</dt>
            <dd>{fundingLabel(action.funding)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/45">Statut</dt>
            <dd>{statusLabel(action.status)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/45">Montant HT</dt>
            <dd className="font-extrabold">{formatEuro(action.amountCents)}</dd>
          </div>
        </dl>
        <h4 className="mt-6 text-sm font-bold">Participants</h4>
        {action.participants.length ? (
          <ul className="mt-2 space-y-1 text-sm text-white/75">
            {action.participants.map((person) => (
              <li key={person.id || person.name}>{person.name}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-white/40">Aucun participant nommé sur cette action.</p>
        )}
        <h4 className="mt-6 text-sm font-bold">Documents</h4>
        <ul className="mt-2 space-y-2 text-sm">
          {action.documents.length ? (
            action.documents.map((doc, index) => (
              <li key={`${doc.kind}-${index}`}>
                {doc.href ? (
                  <Link href={doc.href} className="text-[#C9C2FF] underline-offset-2 hover:underline">
                    {doc.label}
                  </Link>
                ) : (
                  <span className="text-white/50">{doc.label}</span>
                )}
              </li>
            ))
          ) : (
            <li>
              <Link href="/dashboard/entreprise/formations/documents" className="text-[#C9C2FF]">
                Devis et factures
              </Link>
            </li>
          )}
        </ul>
      </aside>
    </div>
  );
}

function ExternalForm({
  employees,
  title,
  setTitle,
  amount,
  setAmount,
  funding,
  setFunding,
  organism,
  setOrganism,
  durationHours,
  setDurationHours,
  scheduledAt,
  setScheduledAt,
  selected,
  setSelected,
  saving,
  onClose,
  onSave,
}: {
  employees: PilotageEmployee[];
  title: string;
  setTitle: (value: string) => void;
  amount: string;
  setAmount: (value: string) => void;
  funding: "pdc" | "opco" | "other";
  setFunding: (value: "pdc" | "opco" | "other") => void;
  organism: string;
  setOrganism: (value: string) => void;
  durationHours: string;
  setDurationHours: (value: string) => void;
  scheduledAt: string;
  setScheduledAt: (value: string) => void;
  selected: string[];
  setSelected: (value: string[] | ((prev: string[]) => string[])) => void;
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-3xl bg-[#12111a] p-6 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-extrabold">Ajouter une formation hors Byound</h3>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-white/60">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 space-y-4">
          <label className="block text-sm font-semibold">
            Intitulé
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none focus:border-violet-400"
            />
          </label>
          <label className="block text-sm font-semibold">
            Organisme
            <input
              value={organism}
              onChange={(e) => setOrganism(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none focus:border-violet-400"
            />
          </label>
          <label className="block text-sm font-semibold">
            Montant HT
            <EuroField value={amount} onChange={setAmount} ariaLabel="Montant HT" />
          </label>
          <label className="block text-sm font-semibold">
            Financement
            <select
              value={funding}
              onChange={(e) => setFunding(e.target.value as "pdc" | "opco" | "other")}
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none"
            >
              <option value="pdc">PDC (déduit de l’enveloppe)</option>
              <option value="opco">OPCO</option>
              <option value="other">Autre / hors financement</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold">
              Date
              <input
                type="date"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none"
              />
            </label>
            <label className="block text-sm font-semibold">
              Durée (heures)
              <input
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
                inputMode="decimal"
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 font-normal outline-none"
              />
            </label>
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">Collaborateurs participants</legend>
            <div className="mt-2 max-h-48 space-y-2 overflow-auto rounded-xl border border-white/10 p-3">
              {employees.length === 0 ? (
                <p className="text-sm text-white/45">Aucun collaborateur dans l’annuaire.</p>
              ) : (
                employees.map((emp) => (
                  <label key={emp.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.includes(emp.id)}
                      onChange={(e) =>
                        setSelected((prev) =>
                          e.target.checked ? [...prev, emp.id] : prev.filter((id) => id !== emp.id),
                        )
                      }
                    />
                    {employeeLabel(emp)}
                  </label>
                ))
              )}
            </div>
          </fieldset>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="w-full rounded-full bg-white py-3 text-sm font-extrabold text-black disabled:opacity-60"
          >
            Ajouter
          </button>
        </div>
      </div>
    </div>
  );
}
