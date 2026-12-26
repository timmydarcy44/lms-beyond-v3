"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  FileUp,
  Receipt,
  Search,
  Sparkles,
  UserPlus,
  Video,
} from "lucide-react";
import { AppleSuccessOverlay } from "@/components/expert/apple-success-overlay";
import { PraticienSlotModal } from "@/components/praticien/slot-create-modal";
import {
  BookingModal,
  ClientModal,
  ImportModal,
  InvoiceModal,
  TestModal,
} from "@/components/praticien/home-modals";
import { praticienPaths } from "@/lib/care/dashboard-paths";
import {
  appointmentDurationMin,
  appointmentTime,
  caDeltaPercent,
  caTotals,
  eurosExact,
  eurosLabel,
  greetingWord,
  groupAppointmentLabel,
  headerDateLabel,
  initialsOf,
  isLiveOrSoon,
  periodRange,
  previousPeriodName,
  rollingMonthBars,
  type CaPeriod,
} from "@/lib/praticien/dashboard-home";
import type { PraticienHomeData } from "@/lib/praticien/load-praticien-home";
import { cn } from "@/lib/utils";

type Modal = "booking" | "invoice" | "client" | "test" | "slot" | "import" | null;

const CARD = "rounded-[30px] border border-[#2E2830] bg-[#151217]";

function formatAmount(cents: number) {
  return `${eurosLabel(cents)}\u00a0€`;
}

export function PraticienCareHome({ data }: { data: PraticienHomeData }) {
  const now = useMemo(() => new Date(data.nowIso), [data.nowIso]);
  const [period, setPeriod] = useState<CaPeriod>("month");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [success, setSuccess] = useState<{ title: string; subtitle?: string } | null>(null);
  const [displayCents, setDisplayCents] = useState(0);
  const [barScale, setBarScale] = useState(0);

  const range = periodRange(period, now);
  const previous = periodRange(period, now, -1);
  const current = caTotals(data.invoices, data.vatLiable, range.start, range.end);
  const previousTotals = caTotals(data.invoices, data.vatLiable, previous.start, previous.end);
  const hasAnyInvoice = data.invoices.length > 0;
  const delta = hasAnyInvoice && previousTotals.count > 0 ? caDeltaPercent(current.billedHt, previousTotals.billedHt) : null;
  const bars = rollingMonthBars(data.invoices, data.vatLiable, now, 7);
  const maxBar = Math.max(...bars.map((bar) => bar.cents), 1);
  const greeting = `${greetingWord(now)}, ${data.firstName}`;
  const subtitle =
    data.sessionsToday > 0
      ? `${headerDateLabel(now)} · ${data.sessionsToday} séance${data.sessionsToday > 1 ? "s" : ""} aujourd’hui`
      : `${headerDateLabel(now)} · Journée libre`;

  const matches = query.trim()
    ? data.clients.filter((client) => {
        const hay = `${client.first_name} ${client.last_name} ${client.email}`.toLowerCase();
        return hay.includes(query.trim().toLowerCase());
      }).slice(0, 6)
    : [];

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = sessionStorage.getItem("praticien-ca-intro") === "1";
    if (reduce || seen) {
      setDisplayCents(current.billedHt);
      setBarScale(1);
      return;
    }
    sessionStorage.setItem("praticien-ca-intro", "1");
    const start = performance.now();
    let frame = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      const eased = 1 - (1 - p) ** 3;
      setDisplayCents(Math.round(current.billedHt * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    setBarScale(0);
    const timers = bars.map((_, index) => window.setTimeout(() => setBarScale(1), 80 * index));
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach((id) => window.clearTimeout(id));
    };
    // intro once per session from first billed amount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setDisplayCents(current.billedHt);
  }, [current.billedHt, period]);

  const groups = data.appointments.reduce<Array<{ label: string; items: typeof data.appointments }>>((acc, item) => {
    const label = groupAppointmentLabel(item.startsAt, now);
    const last = acc[acc.length - 1];
    if (last?.label === label) last.items.push(item);
    else acc.push({ label, items: [item] });
    return acc;
  }, []);

  const saved = (title: string, subtitleText?: string) => {
    setModal(null);
    setSuccess({ title, subtitle: subtitleText });
  };

  const ring = data.week.proposed > 0 ? data.week.free / data.week.proposed : 0;
  const circ = 2 * Math.PI * 38;

  return (
    <div className="relative mx-auto w-full max-w-[1120px] px-4 py-6 pb-24 sm:px-6 sm:py-8">
      <span
        className="pointer-events-none absolute -right-16 -top-24 h-[420px] w-[420px] rounded-full bg-[#E9B8C2]/25 blur-[90px]"
        aria-hidden
      />
      <AppleSuccessOverlay open={Boolean(success)} title={success?.title ?? ""} subtitle={success?.subtitle} onClose={() => setSuccess(null)} />

      <header className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E9B8C2]">Byound Care</p>
          <h1 className="mt-2 text-[32px] font-extrabold tracking-tight text-[#F4EEF1] min-[760px]:text-[40px]">{greeting}</h1>
          <p className="mt-2 text-sm text-[#A79AA3]">{subtitle}</p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A79AA3]" />
          <input
            className="h-12 w-full rounded-full border border-[#2E2830] bg-[#151217] pl-11 pr-4 text-sm text-[#F4EEF1] outline-none placeholder:text-[#A79AA3] focus:border-[#E9B8C2]"
            placeholder="Rechercher un client"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {matches.length ? (
            <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-[20px] border border-[#2E2830] bg-[#151217]">
              {matches.map((client) => (
                <li key={client.id}>
                  <Link
                    href={praticienPaths.dossier(client.id)}
                    className="flex items-center justify-between px-4 py-3 text-sm hover:bg-white/5"
                    onClick={() => setQuery("")}
                  >
                    <span className="font-extrabold">
                      {[client.first_name, client.last_name].filter(Boolean).join(" ")}
                    </span>
                    <span className="text-xs text-[#A79AA3]">{client.email}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </header>

      <div className="relative mt-8 grid gap-4 min-[1200px]:grid-cols-[1.5fr_1fr]">
        <section
          className="relative overflow-hidden rounded-[30px] p-6 text-[#2A1D24]"
          style={{
            background:
              "radial-gradient(120% 80% at 90% -10%, rgba(255,255,255,0.55), transparent 42%), linear-gradient(140deg, #F2C9D1 0%, #E9B8C2 48%, #D99AA8 100%)",
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]">
              Chiffre d’affaires · {period === "month" ? "Mois" : period === "quarter" ? "Trimestre" : "Année"}
            </p>
            <div className="flex rounded-full bg-[#2A1D24]/10 p-1">
              {([
                ["month", "Mois"],
                ["quarter", "Trimestre"],
                ["year", "Année"],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPeriod(key)}
                  className={cn(
                    "h-8 rounded-full px-3 text-xs font-extrabold",
                    period === key ? "bg-[#2A1D24] text-[#E9B8C2]" : "text-[#2A1D24]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {hasAnyInvoice ? (
            <>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <p className="text-[58px] font-extrabold leading-none tracking-[-0.04em]">{formatAmount(displayCents)}</p>
                {delta != null ? (
                  <span
                    className={cn(
                      "mb-2 rounded-full px-3 py-1 text-xs font-extrabold",
                      delta >= 0 ? "bg-[#2A1D24] text-[#8FD3B0]" : "bg-[#2A1D24] text-[#F2C9D1]",
                    )}
                  >
                    {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)} % vs {previousPeriodName(period)}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs font-semibold text-[#2A1D24]/70">CA HT facturé · {range.label}</p>
              <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#2A1D24]/60">Encaissé</p>
                  <p className="mt-1 font-extrabold">{formatAmount(current.collectedHt)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#2A1D24]/60">En attente</p>
                  <p className="mt-1 font-extrabold">{formatAmount(current.pendingHt)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#2A1D24]/60">Séances réalisées</p>
                  <p className="mt-1 font-extrabold">
                    {data.completedEnds.filter((iso) => {
                      const t = new Date(iso).getTime();
                      return t >= range.start.getTime() && t < range.end.getTime();
                    }).length}
                  </p>
                </div>
              </div>
              <div className="mt-6 flex h-24 items-end gap-2">
                {bars.map((bar, index) => (
                  <div key={bar.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${bar.label} · ${eurosExact(bar.cents)} €`}>
                    <span
                      className="w-full max-w-[28px] rounded-full transition-[height] duration-700 motion-reduce:transition-none"
                      style={{
                        height: `${Math.max(8, (bar.cents / maxBar) * 100 * barScale)}%`,
                        background: bar.current ? "#2A1D24" : "rgba(42,29,36,0.33)",
                        transitionDelay: `${index * 80}ms`,
                      }}
                    />
                    <span className="text-[10px] font-bold text-[#2A1D24]/70">{bar.label}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-8">
              <p className="text-lg font-extrabold">Votre chiffre d’affaires apparaîtra ici</p>
              <p className="mt-2 text-sm text-[#2A1D24]/70">Les montants viennent de vos factures Byound Care, en HT.</p>
              <button
                type="button"
                onClick={() => setModal("invoice")}
                className="mt-5 h-11 rounded-full bg-[#2A1D24] px-5 text-sm font-extrabold text-[#E9B8C2]"
              >
                Créer une facture
              </button>
            </div>
          )}
        </section>

        <section className={cn(CARD, "p-5")}>
          <p className="text-sm font-extrabold text-[#F4EEF1]">Accès rapides</p>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-1 min-[480px]:grid min-[480px]:grid-cols-3 min-[480px]:overflow-visible">
            {[
              { id: "booking" as const, label: "Rendez-vous", icon: CalendarDays, pink: true },
              { id: "invoice" as const, label: "Facture", icon: Receipt, pink: false },
              { id: "client" as const, label: "Client", icon: UserPlus, pink: false },
              { id: "test" as const, label: "Envoyer un test", icon: Sparkles, pink: false },
              { id: "slot" as const, label: "Créneau", icon: Clock, pink: false },
              { id: "import" as const, label: "Importer", icon: FileUp, pink: false },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" onClick={() => setModal(item.id)} className="flex min-w-[88px] flex-col items-center gap-2">
                  <span
                    className={cn(
                      "flex h-[62px] w-[62px] items-center justify-center rounded-full border",
                      item.pink
                        ? "border-transparent bg-[linear-gradient(140deg,#F2C9D1,#E9B8C2,#D99AA8)] text-[#2A1D24]"
                        : "border-[#2E2830] bg-[#1B171D] text-[#E9B8C2]",
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-center text-xs font-extrabold text-[#F4EEF1]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className="relative mt-4 grid gap-4 min-[1200px]:grid-cols-[1.5fr_1fr]">
        <section className={cn(CARD, "p-5")}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#F4EEF1]">Prochains rendez-vous</h2>
            <Link href={praticienPaths.agenda} className="text-sm font-extrabold text-[#E9B8C2]">
              Voir l’agenda →
            </Link>
          </div>
          {data.appointments.length ? (
            <div className="mt-4 space-y-4">
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#A79AA3]">{group.label}</p>
                  <ul className="mt-2 space-y-2">
                    {group.items.map((item) => {
                      const live = isLiveOrSoon(item.startsAt, item.endsAt, now);
                      const href = item.clientId ? praticienPaths.dossier(item.clientId) : praticienPaths.rendezVous;
                      return (
                        <li key={item.id}>
                          <div
                            className={cn(
                              "flex items-center gap-3 rounded-[20px] px-3 py-3",
                              live ? "border border-[#E9B8C2]/27 bg-[#E9B8C2]/8" : "bg-[#1B171D]",
                            )}
                          >
                            <div className="w-14 shrink-0">
                              <p className="text-base font-extrabold text-[#F4EEF1]">{appointmentTime(item.startsAt)}</p>
                              <p className="text-[11px] text-[#A79AA3]">{appointmentDurationMin(item.startsAt, item.endsAt)} min</p>
                            </div>
                            <span className="h-10 w-px bg-[#2E2830]" />
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E9B8C2]/20 text-xs font-extrabold text-[#E9B8C2]">
                              {initialsOf(item.clientName)}
                            </span>
                            <Link href={href} className="min-w-0 flex-1">
                              <p className="truncate text-sm font-extrabold text-[#F4EEF1]">{item.clientName}</p>
                              <p className="truncate text-xs text-[#A79AA3]">
                                {item.serviceName} · {item.format === "visio" ? "Visio" : "Cabinet"}
                              </p>
                            </Link>
                            {live ? (
                              item.format === "visio" ? (
                                item.visioUrl ? (
                                  <a href={item.visioUrl} target="_blank" rel="noreferrer" className="rounded-full bg-[#E9B8C2] px-3 py-1.5 text-xs font-extrabold text-[#2A1D24]">
                                    Rejoindre
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E9B8C2] px-3 py-1.5 text-xs font-extrabold text-[#2A1D24]">
                                    <Video className="h-3 w-3" /> Rejoindre
                                  </span>
                                )
                              ) : item.address ? (
                                <a
                                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(item.address)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-full bg-[#E9B8C2] px-3 py-1.5 text-xs font-extrabold text-[#2A1D24]"
                                >
                                  Itinéraire
                                </a>
                              ) : null
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#A79AA3]" />
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-[20px] bg-[#1B171D] p-5">
              <p className="font-extrabold text-[#F4EEF1]">Ouvrez vos disponibilités</p>
              <p className="mt-1 text-sm text-[#A79AA3]">Ajoutez un créneau pour que vos clients puissent réserver.</p>
              <button
                type="button"
                onClick={() => setModal("slot")}
                className="mt-4 h-11 rounded-full bg-[#E9B8C2] px-5 text-sm font-extrabold text-[#2A1D24]"
              >
                Ajouter un créneau
              </button>
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className={cn(CARD, "p-5")}>
            <h2 className="text-base font-extrabold text-[#F4EEF1]">À faire</h2>
            <div className="mt-4 space-y-2">
              {data.todos.toInvoiceCount > 0 ? (
                <TodoRow
                  title={`${data.todos.toInvoiceCount} séance${data.todos.toInvoiceCount > 1 ? "s" : ""} à facturer`}
                  hint={data.todos.toInvoiceCents > 0 ? `${formatAmount(data.todos.toInvoiceCents)} au total` : "Prestations réalisées non facturées"}
                  action="Facturer"
                  color="#F5C77A"
                  onClick={() => setModal("invoice")}
                />
              ) : null}
              {data.todos.testsCount > 0 ? (
                <TodoRow
                  title={`${data.todos.testsCount} résultat${data.todos.testsCount > 1 ? "s" : ""} de tests`}
                  hint="Prêts à être lus"
                  action="Lire"
                  color="#8FD3B0"
                  href={praticienPaths.tests}
                />
              ) : null}
              {data.todos.adminDocsCount > 0 ? (
                <TodoRow
                  title={`${data.todos.adminDocsCount} document${data.todos.adminDocsCount > 1 ? "s" : ""} administratif${data.todos.adminDocsCount > 1 ? "s" : ""}`}
                  hint="À compléter"
                  action="Compléter"
                  color="#B9A8FF"
                  href={praticienPaths.tests}
                />
              ) : null}
              {!data.todos.toInvoiceCount && !data.todos.testsCount && !data.todos.adminDocsCount ? (
                <p className="rounded-[18px] bg-[#1B171D] px-4 py-4 text-sm font-extrabold text-[#8FD3B0]">Tout est à jour ✓</p>
              ) : null}
            </div>
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className="text-base font-extrabold text-[#F4EEF1]">Cette semaine</h2>
            <div className="mt-4 flex items-center gap-4">
              <svg width="100" height="100" viewBox="0 0 100 100" aria-hidden>
                <circle cx="50" cy="50" r="38" fill="none" stroke="#2E2830" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke="#E9B8C2"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${circ * ring} ${circ}`}
                  transform="rotate(-90 50 50)"
                />
                <text x="50" y="54" textAnchor="middle" className="fill-[#F4EEF1] text-[14px] font-extrabold">
                  {data.week.free}/{data.week.proposed}
                </text>
              </svg>
              <div>
                <p className="text-sm font-extrabold text-[#F4EEF1]">
                  {data.week.free} séance{data.week.free > 1 ? "s" : ""} libre{data.week.free > 1 ? "s" : ""}
                </p>
                <p className="mt-1 text-xs text-[#A79AA3]">
                  sur {data.week.proposed} proposée{data.week.proposed > 1 ? "s" : ""} pour les 7 prochains jours
                </p>
                <button type="button" onClick={() => setModal("slot")} className="mt-3 text-sm font-extrabold text-[#E9B8C2]">
                  + Ajouter un créneau
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {modal === "booking" ? (
        <BookingModal clients={data.clients} format={data.format} sessionDurationMin={data.sessionDurationMin} onClose={() => setModal(null)} onSaved={saved} />
      ) : null}
      {modal === "invoice" ? <InvoiceModal clients={data.clients} onClose={() => setModal(null)} onSaved={saved} /> : null}
      {modal === "client" ? <ClientModal onClose={() => setModal(null)} onSaved={saved} /> : null}
      {modal === "test" ? <TestModal clients={data.clients} onClose={() => setModal(null)} onSaved={saved} /> : null}
      {modal === "import" ? <ImportModal onClose={() => setModal(null)} onSaved={saved} /> : null}
      {modal === "slot" ? (
        <PraticienSlotModal
          date={now}
          start="09:00"
          end="18:00"
          format={data.format === "presentiel" ? "presentiel" : data.format === "both" ? "both" : "visio"}
          sessionDurationMin={data.sessionDurationMin}
          bufferMin={data.bufferMin}
          cabinetAddress={data.cabinetAddress}
          onClose={() => setModal(null)}
          onSaved={(result) => saved(result.title, result.subtitle)}
        />
      ) : null}
    </div>
  );
}

function TodoRow({
  title,
  hint,
  action,
  color,
  href,
  onClick,
}: {
  title: string;
  hint: string;
  action: string;
  color: string;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="min-w-0">
        <span className="block text-sm font-extrabold text-[#F4EEF1]">{title}</span>
        <span className="mt-0.5 block text-xs text-[#A79AA3]">{hint}</span>
      </span>
      <span className="rounded-full px-3 py-1.5 text-xs font-extrabold text-[#2A1D24]" style={{ background: color }}>
        {action}
      </span>
    </>
  );
  const className = "flex w-full items-center justify-between gap-3 rounded-[18px] bg-[#1B171D] px-4 py-3 text-left";
  if (href) {
    return (
      <Link href={href} className={className}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {inner}
    </button>
  );
}
