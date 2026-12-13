"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Inbox, Linkedin, Mail, Phone, Users } from "lucide-react";
import { KpiCard, SegmentedFilter } from "@/components/control/chrome";
import { SectionCard } from "@/components/control/ui";
import { surmesureDetailHref } from "@/lib/training-courses/surmesure-ui";
import { staffOwnerMatches } from "@/lib/control/staff-action-owner";
import type { TodayAction, TodayChannel, TodayHome, TodaySaasQuote } from "@/lib/control/today";

function formatDay(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function formatAcceptedAt(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function euros(cents: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(cents / 100);
}

function channelIcon(channel: TodayChannel) {
  if (channel === "linkedin") return <Linkedin className="h-4 w-4" />;
  if (channel === "call") return <Phone className="h-4 w-4" />;
  if (channel === "email") return <Mail className="h-4 w-4" />;
  return <Mail className="h-4 w-4" />;
}

function SaasQuoteRow({
  item,
  busy,
  onIssue,
}: {
  item: TodaySaasQuote;
  busy: boolean;
  onIssue: () => void;
}) {
  const callHref = `/super/agenda?new=1&deal=${encodeURIComponent(item.id)}&company=${encodeURIComponent(item.companyName)}&contact=${encodeURIComponent(item.contactName)}&email=${encodeURIComponent(item.email)}&title=${encodeURIComponent(`Appel devis SaaS — ${item.companyName}`)}`;
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{item.companyName}</span>
        <span className="block truncate text-[12px] text-[#9AA3BD]">
          {[item.contactName, item.email, item.commitment].filter(Boolean).join(" · ")}
        </span>
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-[#C4BAFF]">
          {item.monthlyCents > 0 ? euros(item.monthlyCents) : "Sur devis"}
          {item.monthlyCents > 0 ? " HT / mois" : ""}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={onIssue}
          className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-[#0B1220]"
        >
          {busy ? "Envoi…" : "Créer le devis"}
        </button>
        <Link href={callHref} className="rounded-full border border-[#26304F] px-3 py-1 text-sm">
          Prévoir un appel
        </Link>
      </div>
    </li>
  );
}

function actionLink(action: TodayAction) {
  if (action.href) return { label: "Ouvrir", href: action.href };
  if (action.channel === "call" && action.phone) return { label: "Appeler", href: `tel:${action.phone}` };
  if (action.channel === "email" && action.email) return { label: "Écrire", href: `mailto:${action.email}` };
  if (action.channel === "linkedin" && action.linkedin) return { label: "Écrire", href: action.linkedin };
  if (action.email) return { label: "Écrire", href: `mailto:${action.email}` };
  return { label: "Ouvrir", href: `/super/crm/pipeline-btob/${action.id}` };
}

export function TodayHome({ data }: { data: TodayHome }) {
  const router = useRouter();
  const [scope, setScope] = useState<"me" | "team">(
    data.prospects.some((owner) => staffOwnerMatches(data.email, owner)) ||
      data.actions.some((action) => staffOwnerMatches(data.email, action.ownerEmail))
      ? "me"
      : "team",
  );
  const [busy, setBusy] = useState("");
  const today = new Date();
  const todayKey = data.todayKey;
  const tomorrowKey = data.tomorrowKey;
  const weekEnd = new Date(`${todayKey}T12:00:00`);
  weekEnd.setDate(weekEnd.getDate() + (7 - (weekEnd.getDay() || 7)));
  const weekKey = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, "0")}-${String(weekEnd.getDate()).padStart(2, "0")}`;
  const mine = (owner: string) => scope === "team" || staffOwnerMatches(data.email, owner);

  const actions = data.actions.filter((action) => mine(action.ownerEmail));
  const late = actions.filter((action) => action.date < todayKey);
  const dueToday = actions.filter((action) => action.date === todayKey);
  const dueTomorrow = actions.filter((action) => action.date === tomorrowKey);
  const week = actions.filter((action) => action.date > todayKey && action.date <= weekKey);
  const [bucket, setBucket] = useState<"late" | "today" | "tomorrow" | "week">(
    dueToday.length ? "today" : dueTomorrow.length ? "tomorrow" : late.length ? "late" : "week",
  );
  const shown = (
    bucket === "late" ? late : bucket === "today" ? dueToday : bucket === "tomorrow" ? dueTomorrow : week
  ).slice(0, 5);
  const prospects = data.prospects.filter(mine).length;
  const opens = data.opens.filter((row) => mine(row.ownerEmail));
  const opened = opens.filter((row) => row.opened).length;
  const maxStage = Math.max(1, ...data.stages.map((stage) => stage.owners.filter(mine).length));

  const dateLabel = today.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  async function markDone(id: string) {
    setBusy(id);
    await fetch("/api/super/control/today/done", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setBusy("");
    router.refresh();
  }

  async function issueSaasQuote(id: string) {
    setBusy(id);
    const response = await fetch(`/api/super/saas-quote-requests/${id}/issue`, { method: "POST" });
    setBusy("");
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      window.alert(payload.error || "Impossible de créer le devis.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm capitalize text-[#9AA3BD]">{dateLabel}</p>
          <h1 className="text-[28px] font-extrabold tracking-[-0.6px] sm:text-[32px]">Bonjour {data.firstName}</h1>
        </div>
        <div className="flex max-w-full rounded-full border border-[#26304F] p-1">
          {([
            ["me", "Moi"],
            ["team", "Toute l'équipe"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className="rounded-full px-3 py-1.5 text-sm font-semibold sm:px-4"
              style={{ background: scope === id ? "#6E5BFF" : "transparent", color: scope === id ? "#fff" : "#9AA3BD" }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {data.saasQuotes.length > 0 ? (
        <div
          id="saas-quotes"
          className="rounded-2xl border border-[#3E63E6]/50 bg-[#151A33] px-4 py-3 text-sm text-[#C9D2E8]"
        >
          <p>
            <span className="font-semibold text-white">
              {data.saasQuotes.length} devis SaaS à créer
            </span>
            {" "}
            — un clic envoie le devis, puis prévoyez l’appel.
          </p>
        </div>
      ) : null}

      {dueToday.length + dueTomorrow.length > 0 ? (
        <div className="rounded-2xl border border-[#6E5BFF]/40 bg-[#151A33] px-4 py-3 text-sm text-[#C9D2E8]">
          {dueToday.length > 0 ? (
            <p>
              <span className="font-semibold text-white">{dueToday.length} action{dueToday.length > 1 ? "s" : ""} aujourd’hui</span>
              {dueTomorrow.length > 0 ? ` · ${dueTomorrow.length} demain` : ""}
              . Un mail de rappel part aussi la veille et le jour même.
            </p>
          ) : (
            <p>
              <span className="font-semibold text-white">{dueTomorrow.length} action{dueTomorrow.length > 1 ? "s" : ""} demain</span>
              . Rappel mail prévu demain matin, et encore le jour même.
            </p>
          )}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <KpiCard
          label="CA du mois"
          value={data.revenueCents == null ? "—" : euros(data.revenueCents)}
          hint={data.revenueCents == null ? "Relié aux factures" : "Factures du mois"}
          tone="#6E5BFF"
        />
        <KpiCard
          label="Demandes de formation"
          value={String(data.incomingDemandes.length)}
          hint="Catalogue / session · à chiffrer"
          tone="#F2CF6B"
          icon={<Inbox className="h-4 w-4" />}
        />
        <KpiCard
          label="Demandes sur-mesure"
          value={String(data.incomingSurmesure.length)}
          hint="Fiches rédigées par l’entreprise"
          tone="#8B7BFF"
          icon={<Inbox className="h-4 w-4" />}
        />
        <KpiCard
          label="Propositions acceptées"
          value={String(data.acceptedProposals.length)}
          hint="Sur-mesure · 30 derniers jours"
          tone="#6BE39B"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiCard label="Prospects" value={String(prospects)} icon={<Users className="h-4 w-4" />} />
        <KpiCard label="Actions en retard" value={String(late.length)} valueColor="#FF5C7A" tone="#FF5C7A" hint="À reprogrammer ou traiter" icon={<AlertTriangle className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <div className="space-y-4">
          <SectionCard
            color="#3E63E6"
            title="Devis SaaS"
            subtitle="Configurateur /tarifs — créer le devis en un clic, puis l’appel"
          >
            <ul className="divide-y divide-[#1A2340]">
              {data.saasQuotes.length === 0 ? (
                <li className="py-6 text-sm text-[#9AA3BD]">Aucune demande de devis SaaS en attente.</li>
              ) : null}
              {data.saasQuotes.map((item) => (
                <SaasQuoteRow
                  key={item.id}
                  item={item}
                  busy={busy === item.id}
                  onIssue={() => void issueSaasQuote(item.id)}
                />
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            color="#F2CF6B"
            title="Demandes de formation"
            subtitle="Catalogue ou session — site / dashboard"
            action={<Link href="/super/crm/demandes" className="text-sm text-[#C4BAFF]">Tout voir</Link>}
          >
            <ul className="divide-y divide-[#1A2340]">
              {data.incomingDemandes.length === 0 ? (
                <li className="py-6 text-sm text-[#9AA3BD]">Aucune demande en attente.</li>
              ) : null}
              {data.incomingDemandes.slice(0, 6).map((demande) => (
                <li key={demande.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{demande.courseTitle}</span>
                    <span className="block truncate text-[12px] text-[#9AA3BD]">
                      {[demande.organizationName, demande.contactName].filter(Boolean).join(" · ")}
                      {demande.source === "site_request" ? " · Site" : " · Dashboard"}
                    </span>
                  </span>
                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <span className="text-sm text-[#C4BAFF]">
                      {demande.amountHtCents != null && demande.amountHtCents > 0
                        ? euros(demande.amountHtCents)
                        : "À chiffrer"}
                    </span>
                    <Link
                      href={`/super/crm/demandes?dossier=${demande.id}`}
                      className="rounded-full border border-[#26304F] px-3 py-1 text-sm"
                    >
                      Ouvrir
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            color="#8B7BFF"
            title="Demandes sur-mesure"
            subtitle="Fiches rédigées par l’entreprise, hors catalogue"
            action={<Link href="/super/crm/demandes-surmesure" className="text-sm text-[#C4BAFF]">Tout voir</Link>}
          >
            <ul className="divide-y divide-[#1A2340]">
              {data.incomingSurmesure.length === 0 ? (
                <li className="py-6 text-sm text-[#9AA3BD]">Aucune demande sur-mesure en attente.</li>
              ) : null}
              {data.incomingSurmesure.slice(0, 6).map((demande) => (
                <li key={demande.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{demande.courseTitle}</span>
                    <span className="block truncate text-[12px] text-[#9AA3BD]">
                      {[demande.organizationName, demande.contactName].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <Link
                    href={`/super/crm/demandes-surmesure?dossier=${demande.id}`}
                    className="rounded-full border border-[#26304F] px-3 py-1 text-sm"
                  >
                    Ouvrir
                  </Link>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            color="#6BE39B"
            title="Propositions acceptées"
            subtitle="La RH a validé une formation sur-mesure"
          >
            <ul id="accepted-proposals" className="divide-y divide-[#1A2340]">
              {data.acceptedProposals.length === 0 ? (
                <li className="py-6 text-sm text-[#9AA3BD]">Aucune acceptation récente.</li>
              ) : null}
              {data.acceptedProposals.slice(0, 8).map((item) => (
                <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.courseTitle}</span>
                    <span className="block truncate text-[12px] text-[#9AA3BD]">
                      {item.organizationName}
                      {item.acceptedAt ? ` · Acceptée le ${formatAcceptedAt(item.acceptedAt)}` : ""}
                    </span>
                  </span>
                  <Link
                    href={surmesureDetailHref(item.organizationId, item.id)}
                    className="shrink-0 rounded-full border border-[#26304F] px-3 py-1 text-sm"
                  >
                    Ouvrir
                  </Link>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            color="#6E5BFF"
            title="Mes actions"
            subtitle="Les cinq prochaines du filtre"
            action={<Link href="/super/crm/pipeline" className="text-sm text-[#C4BAFF]">Tout voir</Link>}
          >
            <SegmentedFilter
              value={bucket}
              onChange={(id) => setBucket(id as typeof bucket)}
              items={[
                { id: "late", label: "En retard", count: late.length },
                { id: "today", label: "Aujourd'hui", count: dueToday.length },
                { id: "tomorrow", label: "Demain", count: dueTomorrow.length },
                { id: "week", label: "Cette semaine", count: week.length },
              ]}
            />
            <ul className="mt-4 divide-y divide-[#1A2340]">
              {shown.length === 0 ? <li className="py-6 text-sm text-[#9AA3BD]">Aucune action dans ce filtre.</li> : null}
              {shown.map((action) => {
                const link = actionLink(action);
                const lateRow = action.date < todayKey;
                return (
                  <li key={action.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#1A2340] text-[#C9D2E8]">
                        {channelIcon(action.channel)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{action.title}</span>
                        <span className="block truncate text-[12px] text-[#9AA3BD]">
                          {[action.company, action.contact].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-2 pl-11 sm:justify-end sm:pl-0">
                      <span className="text-sm" style={{ color: lateRow ? "#FF5C7A" : "#C4BAFF" }}>
                        {formatDay(action.date)}
                      </span>
                      <div className="flex items-center gap-2">
                        <a href={link.href} className="rounded-full border border-[#26304F] px-3 py-1 text-sm">
                          {link.label}
                        </a>
                        {action.kind && action.kind !== "pipeline" ? null : (
                          <button
                            type="button"
                            disabled={busy === action.id}
                            onClick={() => void markDone(action.id)}
                            className="grid h-8 w-8 place-items-center rounded-full bg-[#163228] text-[#6BE39B]"
                            title="Marquer faite"
                          >
                            ✓
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard color="#8B7BFF" title="Pipeline B2B" subtitle="Prospects par étape" action={<Link href="/super/crm/pipeline" className="text-sm text-[#C4BAFF]">Ouvrir le pipeline</Link>}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {data.stages.map((stage) => {
                const count = stage.owners.filter(mine).length;
                return (
                  <div key={stage.slug} className="rounded-2xl border border-[#1A2340] bg-[#0B1122] px-3 py-3">
                    <p className="text-[12px] text-[#9AA3BD]">{stage.label}</p>
                    <p className="mt-1 text-xl font-extrabold">{count}</p>
                    <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[#1A2340]">
                      <span className="block h-full rounded-full bg-[#6E5BFF]" style={{ width: `${Math.round((count / maxStage) * 100)}%` }} />
                    </span>
                  </div>
                );
              })}
            </div>
          </SectionCard>
          <SectionCard color="#F2CF6B" title="Alertes" subtitle="À traiter">
            {data.alerts.length === 0 ? <p className="text-sm text-[#9AA3BD]">Aucune alerte.</p> : null}
            <ul className="space-y-2">
              {data.alerts.map((alert) => (
                <li key={alert.id}>
                  <Link href={alert.href} className="flex items-center justify-between rounded-xl bg-[#0B1122] px-3 py-2 text-sm">
                    <span>{alert.count} {alert.label}</span>
                    <span className="text-[#9AA3BD]">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          </SectionCard>
          <SectionCard color="#5EDCC3" title="CFA · Byound School" subtitle="Admissions">
            <div className="grid grid-cols-3 gap-2">
              <KpiCard label="Candidats" value={String(data.cfa.candidates)} tone="#5EDCC3" />
              <KpiCard label="Actifs" value={String(data.cfa.active)} tone="#5EDCC3" />
              <KpiCard label="À relire" value={String(data.cfa.review)} tone="#F2CF6B" />
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              {data.cfa.withoutCompany > 0 ? (
                <li><Link href="/super/crm/cfa" className="text-[#5EDCC3]">{data.cfa.withoutCompany} candidats sans entreprise d'accueil</Link></li>
              ) : null}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
