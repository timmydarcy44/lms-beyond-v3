"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { MetalBadgeCard } from "@/components/openbadges/metal-badge-card";
import { formatEuroDelta, formatEurosHt, summarizeRevenue, type BillingDoc } from "@/lib/control/policy";
import { AccountActivityTimeline } from "./account-activity-timeline";
import { formatEuro } from "@/lib/money/format-euro";
import { startClientView } from "@/lib/control/start-client-view";
import type { loadAccountDetail } from "@/lib/control/load";
import { DisabledTip, EmptyState, Field, KpiCard, SegmentedFilter, SidePanel, fieldClass } from "./chrome";
import { AccountFormationRequestWizard } from "./account-formation-request-wizard";
import { AccountDossiersTab } from "./account-dossiers-tab";
import { AccountIncomingDemandesTab } from "./account-incoming-demandes-tab";
import { AccountOverview, accountHeaderMeta, useAccountKpis } from "./account-overview";
import { AccountQualiopiCoffre } from "./account-qualiopi-coffre";
import { AccountMembersTab } from "./account-members-tab";
import { AccountSurMesureTab } from "./account-surmesure-tab";
import { IssueInvoicePanel } from "./issue-invoice-panel";
import { InvoicePreviewModal } from "./invoice-preview-modal";
import { QuotePreviewModal } from "./quote-preview-modal";
import { defaultBuyerKindForAccount } from "@/lib/billing/installments";
import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import { AccountBesoinsTab } from "./account-besoins-tab";
import { AccountAlternanceTab } from "./account-alternance-tab";
import { EntreprisePilotageClient } from "@/components/entreprise/entreprise-pilotage-client";
import { AccountLogoEditor } from "./account-logo-editor";
import { OrganizationFeaturesPanel } from "@/components/super-admin/organization-features-panel";
import { SuperPulseToggle } from "@/components/pulse/super-pulse-toggle";
import { formatPersonName } from "@/lib/control/account-participants-format";
import { deleteOrganizationAction } from "@/app/super/organisations/[id]/actions";

type Detail = Awaited<ReturnType<typeof loadAccountDetail>>;

function documentTtcCents(doc: {
  amount_ht_cents?: number | null;
  amount_tva_cents?: number | null;
  amount_ttc_cents?: number | null;
}) {
  const ttc = Number(doc.amount_ttc_cents ?? 0);
  if (ttc > 0) return ttc;
  return Math.max(0, Number(doc.amount_ht_cents ?? 0) + Number(doc.amount_tva_cents ?? 0));
}

/** Onglets de contenu (sous-vues comprises). */
type Tab =
  | "overview"
  | "members"
  | "courses"
  | "dossiers"
  | "demandes"
  | "surmesure"
  | "besoins"
  | "alternance"
  | "badges"
  | "revenue"
  | "funding"
  | "pilotage"
  | "documents"
  | "journal"
  | "modules"
  | "tests";

type NavId =
  | "overview"
  | "formations"
  | "besoins"
  | "alternance"
  | "saas"
  | "members"
  | "revenue"
  | "pilotage"
  | "documents"
  | "journal";

const NAV_ITEMS: Array<{ id: NavId; label: string }> = [
  { id: "overview", label: "Vue d'ensemble" },
  { id: "besoins", label: "Besoins" },
  { id: "alternance", label: "Alternance" },
  { id: "formations", label: "Formations" },
  { id: "members", label: "Membres" },
  { id: "saas", label: "Produits SaaS" },
  { id: "revenue", label: "Chiffre d'affaires" },
  { id: "pilotage", label: "Pilotage" },
  { id: "documents", label: "Coffre Qualiopi" },
  { id: "journal", label: "Journal" },
];

const FORMATIONS_SUB: Array<{ id: Tab; label: string }> = [
  { id: "demandes", label: "Demandes entrantes" },
  { id: "dossiers", label: "Dossiers formation" },
  { id: "surmesure", label: "Sur-mesure" },
  { id: "courses", label: "Accès LMS" },
  { id: "badges", label: "Open Badges" },
];

const LEGACY_TAB_IDS: Tab[] = [
  "overview",
  "members",
  "courses",
  "dossiers",
  "demandes",
  "surmesure",
  "besoins",
  "alternance",
  "badges",
  "revenue",
  "funding",
  "pilotage",
  "documents",
  "journal",
  "modules",
  "tests",
];

function navFromTab(tab: Tab): NavId {
  if (tab === "dossiers" || tab === "demandes" || tab === "surmesure" || tab === "courses" || tab === "badges")
    return "formations";
  if (tab === "besoins") return "besoins";
  if (tab === "alternance") return "alternance";
  if (tab === "modules") return "saas";
  if (tab === "revenue") return "revenue";
  if (tab === "funding" || tab === "pilotage") return "pilotage";
  if (tab === "members") return "members";
  if (tab === "documents") return "documents";
  if (tab === "journal") return "journal";
  return "overview";
}

function defaultTabForNav(nav: NavId): Tab {
  if (nav === "formations") return "demandes";
  if (nav === "besoins") return "besoins";
  if (nav === "alternance") return "alternance";
  if (nav === "saas") return "modules";
  if (nav === "revenue") return "revenue";
  if (nav === "pilotage") return "pilotage";
  if (nav === "members") return "members";
  if (nav === "documents") return "documents";
  if (nav === "journal") return "journal";
  return "overview";
}

export function AccountFile({
  detail,
  initialTab,
  embedded = false,
  initialDealId,
}: {
  detail: Detail;
  initialTab?: string;
  embedded?: boolean;
  /** Deal pipeline à lier lors de l’ouverture de l’onglet Besoins. */
  initialDealId?: string | null;
}) {
  const account = detail.account;
  const router = useRouter();
  const [besoinDealId, setBesoinDealId] = useState<string | null>(initialDealId ?? null);
  const [tab, setTab] = useState<Tab>(() => {
    if (isTab(initialTab)) {
      if (initialTab === "tests") return "overview";
      if (initialTab === "funding") return "pilotage";
      return initialTab;
    }
    return "overview";
  });
  const [actionsOpen, setActionsOpen] = useState(false);
  const [panel, setPanel] = useState<"invite" | "course" | "badge" | "import" | null>(null);
  const [invitePrefill, setInvitePrefill] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
  } | null>(null);
  const [requestWizardOpen, setRequestWizardOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [passwordInviteBusy, setPasswordInviteBusy] = useState(false);
  const [clientViewBusy, setClientViewBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const kpis = useAccountKpis(detail);

  useEffect(() => {
    if (initialDealId) {
      setBesoinDealId(initialDealId);
      return;
    }
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("dealId");
      if (fromUrl) setBesoinDealId(fromUrl);
    } catch {
      /* ignore */
    }
  }, [initialDealId]);

  const activeNav = navFromTab(tab);
  const spaceReason = !detail.schemaReady
    ? "L'ouverture d'espace n'est pas encore disponible (migration comptes clients)."
    : null;

  async function openClientView() {
    if (!account?.id || clientViewBusy || spaceReason) return;
    setClientViewBusy(true);
    try {
      const result = await startClientView(account.id);
      if (!result.ok) {
        setNotice(result.error);
        return;
      }
      window.location.href = "/dashboard/entreprise";
    } finally {
      setClientViewBusy(false);
    }
  }

  function openInvite(prefill?: { firstName?: string; lastName?: string; email?: string }) {
    setInvitePrefill(prefill ?? null);
    setPanel("invite");
  }

  function openTab(next: Tab) {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  function openNav(nav: NavId) {
    openTab(defaultTabForNav(nav));
  }

  if (!account) return null;

  const adminMember = detail.members.find((member) => member.role === "admin" && member.email);
  const adminEmail = adminMember?.email;
  const adminNeedsPasswordInvite = Boolean(
    adminMember && (adminMember.invited || !adminMember.lastSeenAt),
  );
  const headerMeta = accountHeaderMeta(account);

  async function sendAdminPasswordInvite() {
    if (!account?.id || passwordInviteBusy) return;
    setPasswordInviteBusy(true);
    try {
      const res = await fetch(`/api/super/comptes-clients/${account.id}/send-password-invite`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; email?: string };
      if (!res.ok) {
        setNotice(json.error || "Envoi impossible");
        return;
      }
      setNotice(`Lien mdp envoyé${json.email ? ` à ${json.email}` : ""}.`);
      router.refresh();
    } finally {
      setPasswordInviteBusy(false);
    }
  }

  async function deleteAccount() {
    if (!account?.id || deleteBusy) return;
    if (!window.confirm(`Supprimer l'entreprise « ${account.name} » ? Cette action est irréversible.`)) {
      return;
    }
    if (!window.confirm("CONFIRMATION FINALE : supprimer définitivement ce compte client et ses données liées ?")) {
      return;
    }
    setDeleteBusy(true);
    setActionsOpen(false);
    try {
      const result = await deleteOrganizationAction(account.id);
      if (!result.success) {
        setNotice(result.error || "Suppression impossible");
        return;
      }
      router.push("/super/organisations");
      router.refresh();
    } catch {
      setNotice("Suppression impossible");
    } finally {
      setDeleteBusy(false);
    }
  }
  const statusLabel =
    account.status === "demo" ? "Démo" : account.status === "active" ? "Actif" : "À configurer";
  const statusTone =
    account.status === "active"
      ? { bg: "#163228", fg: "#6BE39B" }
      : { bg: "#3A3118", fg: "#F2CF6B" };

  return (
    <div className="mx-auto max-w-[1240px] px-6 py-8">
      {embedded ? null : (
        <p className="mb-4 text-sm text-[#9AA3BD]">
          <Link href="/super/organisations" className="font-semibold text-[#A99BFF]">
            ‹ Comptes clients
          </Link>
          <span className="text-[#6C7593]"> / {account.name}</span>
        </p>
      )}

      {embedded ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {account.id ? (
            <AccountLogoEditor
              organizationId={account.id}
              organizationName={account.name}
              initialLogoUrl={account.logoUrl}
              initials={initials(account.name)}
              onNotice={setNotice}
            />
          ) : null}
          <AccountManagerPicker detail={detail} onNotice={setNotice} />
          {adminEmail ? (
            <button
              type="button"
              disabled={passwordInviteBusy}
              onClick={() => void sendAdminPasswordInvite()}
              className="rounded-full border border-[#F2CF6B]/50 bg-[#3A3118] px-4 py-2 text-sm font-semibold text-[#F2CF6B] disabled:opacity-50"
            >
              {passwordInviteBusy ? "Envoi…" : "Envoyer le lien mdp"}
            </button>
          ) : null}
          {spaceReason ? (
            <DisabledTip label="Voir comme le client ↗" reason={spaceReason} variant="primary" />
          ) : (
            <button
              type="button"
              disabled={clientViewBusy}
              onClick={() => void openClientView()}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E] disabled:opacity-50"
            >
              {clientViewBusy ? "Ouverture…" : "Voir comme le client ↗"}
            </button>
          )}
          <button
            type="button"
            disabled={deleteBusy}
            onClick={() => void deleteAccount()}
            className="rounded-full border border-[#FF8A9B]/40 bg-[#3A1820] px-4 py-2 text-sm font-semibold text-[#FF8A9B] disabled:opacity-50"
          >
            {deleteBusy ? "Suppression…" : "Supprimer l'entreprise"}
          </button>
        </div>
      ) : (
        <header
          className="overflow-hidden rounded-[30px] border border-[#2A3157] p-[28px_30px]"
          style={{
            background:
              "radial-gradient(120% 140% at 0% 0%, #2A2270 0%, #151B3A 45%, #111831 100%)",
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <AccountLogoEditor
                organizationId={account.id}
                organizationName={account.name}
                initialLogoUrl={account.logoUrl}
                initials={initials(account.name)}
                onNotice={setNotice}
              />
              <div className="min-w-0">
                <h1 className="text-[38px] font-extrabold leading-none tracking-[-1.2px] text-[#F2F4FA]">
                  {account.name}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full px-2.5 py-1 font-semibold" style={{ background: statusTone.bg, color: statusTone.fg }}>
                    {statusLabel}
                  </span>
                  <span className="rounded-full bg-[#1A2340] px-2.5 py-1 text-[#C9D2E8]">
                    {account.kind === "demo" ? "Démo" : account.kind === "internal" ? "Interne" : "Entreprise"}
                  </span>
                  {account.roleBusiness ? (
                    <span className="rounded-full bg-[#1A2340] px-2.5 py-1 text-[#C9D2E8]">Business</span>
                  ) : null}
                  {account.roleCfa ? (
                    <span className="rounded-full bg-[#1A2340] px-2.5 py-1 text-[#C9D2E8]">CFA</span>
                  ) : null}
                  {account.isTest ? (
                    <span className="rounded-full border border-dashed border-[#6C7593] px-2.5 py-1 text-[#9AA3BD]">
                      Compte test
                    </span>
                  ) : null}
                </div>
                {headerMeta ? <p className="mt-3 text-sm text-[#9AA3BD]">{headerMeta}</p> : null}
              </div>
            </div>

            <div className="flex flex-col items-end gap-3">
              <AccountManagerPicker detail={detail} onNotice={setNotice} />
              <div className="flex flex-wrap justify-end gap-2">
                {adminEmail ? (
                  <button
                    type="button"
                    disabled={passwordInviteBusy}
                    onClick={() => void sendAdminPasswordInvite()}
                    className="rounded-full border border-[#F2CF6B]/50 bg-[#3A3118] px-4 py-2 text-sm font-semibold text-[#F2CF6B] disabled:opacity-50"
                    title={
                      adminNeedsPasswordInvite
                        ? "Envoie le lien de création de mot de passe à l’admin"
                        : "Renvoyer le lien de création de mot de passe"
                    }
                  >
                    {passwordInviteBusy ? "Envoi…" : "Envoyer le lien mdp"}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setRequestWizardOpen(true)}
                  className="rounded-full bg-[#6E5BFF]/15 px-4 py-2 text-sm font-semibold text-[#C9C2FF]"
                >
                  ＋ Demande de formation
                </button>
                {spaceReason ? (
                  <DisabledTip label="Voir comme le client ↗" reason={spaceReason} variant="primary" />
                ) : (
                  <button
                    type="button"
                    disabled={clientViewBusy}
                    onClick={() => void openClientView()}
                    className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E] disabled:opacity-50"
                    title="Ouvre le tableau de bord entreprise tel que le client le voit (lecture seule)"
                  >
                    {clientViewBusy ? "Ouverture…" : "Voir comme le client ↗"}
                  </button>
                )}
                <span className="relative">
                  <button
                    type="button"
                    aria-label="Plus d'actions"
                    onClick={() => setActionsOpen((value) => !value)}
                    className="grid h-10 w-10 place-items-center rounded-full border border-[#3A4668] bg-[#151C33] text-lg text-[#E8ECF8]"
                  >
                    ⋯
                  </button>
                  {actionsOpen ? (
                    <span className="absolute right-0 z-20 mt-2 w-56 rounded-2xl border border-[#26304F] bg-[#111831] p-2 text-sm">
                      {adminEmail ? (
                        <a
                          className="block w-full rounded-xl px-2 py-1.5 text-left"
                          href={`mailto:${adminEmail}`}
                          onClick={() => setActionsOpen(false)}
                        >
                          Contacter l&apos;admin
                        </a>
                      ) : (
                        <span className="block px-2 py-1.5 text-[#6C7593]">Aucun admin à contacter</span>
                      )}
                      {adminEmail ? (
                        <button
                          type="button"
                          className="block w-full rounded-xl px-2 py-1.5 text-left"
                          onClick={() => {
                            setActionsOpen(false);
                            void sendAdminPasswordInvite();
                          }}
                        >
                          Envoyer le lien mdp
                        </button>
                      ) : null}
                      <button type="button" className="block w-full rounded-xl px-2 py-1.5 text-left" onClick={() => { setActionsOpen(false); openInvite(); }}>Inviter</button>
                      <button type="button" className="block w-full rounded-xl px-2 py-1.5 text-left" onClick={() => { setActionsOpen(false); setPanel("course"); openTab("courses"); }}>Accès LMS</button>
                      <button type="button" className="block w-full rounded-xl px-2 py-1.5 text-left" onClick={() => { setActionsOpen(false); setPanel("badge"); }}>Créer un Open Badge</button>
                      <button
                        type="button"
                        disabled={deleteBusy}
                        className="block w-full rounded-xl px-2 py-1.5 text-left font-semibold text-[#FF8A9B] disabled:opacity-50"
                        onClick={() => void deleteAccount()}
                      >
                        {deleteBusy ? "Suppression…" : "Supprimer l'entreprise"}
                      </button>
                    </span>
                  ) : null}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 lg:grid-cols-4">
            {kpis.map((kpi, index) => (
              <div
                key={kpi.label}
                className={`min-w-0 ${index > 0 ? "lg:border-l lg:border-white/10 lg:pl-5" : ""} ${index % 2 === 1 ? "border-l border-white/10 pl-5 lg:border-l" : ""}`}
              >
                <div className="flex items-center gap-2 text-xs text-[#9AA3BD]">
                  <span className="h-2 w-2 rounded-full" style={{ background: kpi.color }} />
                  {kpi.label}
                </div>
                <p className="mt-1 text-[30px] font-extrabold leading-none text-[#F2F4FA]">{kpi.value}</p>
                <p className="mt-2 text-xs text-[#6C7593]">{kpi.sub}</p>
              </div>
            ))}
          </div>
        </header>
      )}

      <TabBar
        nav={activeNav}
        tab={tab}
        counts={tabCounts(detail)}
        onNavChange={openNav}
        onTabChange={openTab}
      />
      {notice ? <p className="mt-4 text-sm text-[#6BE39B]">{notice}</p> : null}

      {tab === "overview" ? (
        <AccountOverview
          detail={detail}
          onNewRequest={() => setRequestWizardOpen(true)}
          onOpenDossiers={() => openTab("dossiers")}
          onOpenDemandes={() => openTab("demandes")}
          onOpenSurmesure={() => openTab("surmesure")}
          onOpenLms={() => openTab("courses")}
          onOpenSaas={() => openTab("modules")}
          onInvite={() => openInvite()}
          onOpenJournal={() => openTab("journal")}
        />
      ) : null}
      {tab === "members" ? (
        <AccountMembersTab
          organizationId={account.id}
          organizationName={account.name}
          roleCfa={Boolean(account.roleCfa)}
          initialPeople={detail.people}
          onInvite={openInvite}
          onImport={() => setPanel("import")}
          onNotice={setNotice}
        />
      ) : null}
      {tab === "courses" ? <CoursesTab detail={detail} onAssign={() => setPanel("course")} /> : null}
      {tab === "demandes" ? <AccountIncomingDemandesTab organizationId={account.id} /> : null}
      {tab === "dossiers" ? (
        <AccountDossiersTab
          organizationId={account.id}
          invoicedHtCents={account.revenue12HtCents}
          onNewRequest={() => setRequestWizardOpen(true)}
        />
      ) : null}
      {tab === "surmesure" ? (
        <AccountSurMesureTab organizationId={account.id} organizationName={account.name} />
      ) : null}
      {tab === "besoins" ? (
        <AccountBesoinsTab
          organizationId={account.id}
          organizationName={account.name}
          initialDealId={besoinDealId}
        />
      ) : null}
      {tab === "alternance" ? <AccountAlternanceTab organizationId={account.id} /> : null}
      {tab === "badges" ? <BadgesTab detail={detail} onCreate={() => setPanel("badge")} /> : null}
      {tab === "revenue" ? <RevenueTab detail={detail} /> : null}
      {tab === "pilotage" || tab === "funding" ? (
        <div className="mt-6">
          <EntreprisePilotageClient
            apiPath={`/api/super/comptes-clients/${account.id}/pilotage`}
            employees={(detail.employees ?? []).map((row) => ({
              id: String((row as { id?: string }).id ?? ""),
              first_name: (row as { first_name?: string | null }).first_name ?? null,
              last_name: (row as { last_name?: string | null }).last_name ?? null,
              email: (row as { email?: string | null }).email ?? null,
            }))}
          />
        </div>
      ) : null}
      {tab === "documents" ? <AccountQualiopiCoffre organizationId={account.id} /> : null}
      {tab === "modules" ? <SaasOffersTab orgId={account.id} modules={account.modules} /> : null}
      {tab === "journal" ? <JournalTab detail={detail} name={account.name} /> : null}

      {panel === "invite" ? (
        <InvitePanel
          orgId={account.id}
          courses={detail.lmsCourses}
          prefill={invitePrefill}
          onClose={() => {
            setPanel(null);
            setInvitePrefill(null);
          }}
          onDone={(message) => {
            setNotice(message);
            setInvitePrefill(null);
            router.refresh();
          }}
        />
      ) : null}
      {panel === "course" ? <AssignPanel orgId={account.id} courses={detail.lmsCourses} people={detail.people} onClose={() => setPanel(null)} onDone={(message) => { setNotice(message); router.refresh(); }} /> : null}
      {panel === "badge" ? <BadgePanel orgId={account.id} onClose={() => setPanel(null)} onDone={(message) => { setNotice(message); router.refresh(); }} /> : null}
      {panel === "import" ? <ImportPanel orgId={account.id} onClose={() => setPanel(null)} onDone={(message) => { setNotice(message); router.refresh(); }} /> : null}
      {requestWizardOpen ? (
        <AccountFormationRequestWizard
          orgId={account.id}
          orgName={account.name}
          contactEmail={detail.members.find((m) => m.role === "admin" && m.email.includes("@"))?.email}
          contactName={detail.members.find((m) => m.role === "admin")?.name}
          orgAddress={{
            addressLine: account.addressLine,
            addressZip: account.addressZip,
            addressCity: account.addressCity,
            siret: account.siret,
          }}
          people={detail.people}
          onClose={() => setRequestWizardOpen(false)}
          onDone={(message) => {
            setNotice(message);
            openTab("dossiers");
            router.refresh();
          }}
          onAddressSaved={() => router.refresh()}
        />
      ) : null}
    </div>
  );
}

function isTab(value: string | undefined): value is Tab {
  return Boolean(value && LEGACY_TAB_IDS.includes(value as Tab));
}

function tabCounts(detail: Detail): Partial<Record<Tab | NavId, number>> {
  const dossiers = detail.dossiers?.total ?? 0;
  const badges = detail.badges.length || detail.assertions.length;
  return {
    members: detail.people.length,
    dossiers,
    demandes: detail.inbox?.demandes.length ?? 0,
    courses: detail.courses.length,
    badges,
    surmesure: 0,
    formations: dossiers + (detail.inbox?.demandes.length ?? 0) + detail.courses.length + badges,
  };
}

function TabBar({
  nav,
  tab,
  counts,
  onNavChange,
  onTabChange,
}: {
  nav: NavId;
  tab: Tab;
  counts: Partial<Record<Tab | NavId, number>>;
  onNavChange: (nav: NavId) => void;
  onTabChange: (tab: Tab) => void;
}) {
  const subItems = nav === "formations" ? FORMATIONS_SUB : null;

  return (
    <div className="mt-6 space-y-3">
      <div className="inline-flex max-w-full overflow-x-auto rounded-full border border-[#1A2340] bg-[#111831] p-[5px]">
        {NAV_ITEMS.map((item) => {
          const active = nav === item.id;
          const count =
            item.id === "formations"
              ? counts.formations
              : item.id === "members"
                ? counts.members
                : item.id === "besoins"
                  ? counts.besoins
                  : undefined;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavChange(item.id)}
              className="shrink-0 rounded-full px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap"
              style={{
                background: active ? "#FFFFFF" : "transparent",
                color: active ? "#0A0F1E" : "#B7BED3",
              }}
            >
              {item.label}
              {count != null ? (
                <span
                  className="ml-1.5 rounded-full px-1.5 text-[11px]"
                  style={{
                    background: active ? "#E8ECF8" : "#1A2340",
                    color: active ? "#0A0F1E" : "#B7BED3",
                  }}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {subItems ? (
        <div
          className={`inline-flex max-w-full flex-wrap gap-1 overflow-x-auto rounded-2xl border border-[#1A2340] p-1 ${
            nav === "formations" ? "bg-[#0B1122]" : "bg-[#111831]"
          }`}
        >
          {subItems.map((item) => {
            const active = tab === item.id;
            const count = counts[item.id];
            const formationsStyle = nav === "formations";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap"
                style={
                  formationsStyle
                    ? {
                        background: active ? "rgba(110,91,255,0.15)" : "transparent",
                        color: active ? "#C9C2FF" : "#9AA3BD",
                        boxShadow: active ? "inset 0 0 0 1px rgba(110,91,255,0.45)" : undefined,
                      }
                    : {
                        background: active ? "#6E5BFF" : "#151C33",
                        color: active ? "#fff" : "#C9D2E8",
                        border: active ? "1px solid transparent" : "1px solid #3A4668",
                      }
                }
              >
                {item.label}
                {count != null ? <span className="ml-1.5 opacity-70">{count}</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function CoursesTab({ detail, onAssign }: { detail: Detail; onAssign: () => void }) {
  const [filter, setFilter] = useState("running");
  const assigned = detail.courses;
  const rows = filter === "lms" ? detail.lmsCourses : assigned.filter((course) => {
    if (filter === "upcoming") return course.status === "draft";
    if (filter === "done") return course.status === "archived" || course.status === "completed";
    return course.status !== "draft" && course.status !== "archived" && course.status !== "completed";
  });
  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedFilter value={filter} onChange={setFilter} items={[
          { id: "running", label: "En cours", count: assigned.filter((course) => course.status !== "draft").length },
          { id: "upcoming", label: "À venir", count: assigned.filter((course) => course.status === "draft").length },
          { id: "done", label: "Terminées", count: assigned.filter((course) => course.status === "archived" || course.status === "completed").length },
          { id: "lms", label: "LMS Byound", count: detail.lmsCourses.length },
        ]} />
        {detail.lmsCourses.length === 0 ? (
          <span className="ml-auto"><DisabledTip label="Assigner une formation" reason="Aucune formation LMS Byound disponible" /></span>
        ) : (
          <button type="button" className="ml-auto rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white" onClick={() => onAssign()}>Assigner une formation</button>
        )}
      </div>
      {rows.length === 0 ? <EmptyState title={filter === "lms" ? "Aucune formation LMS disponible à assigner." : "Aucune formation assignée à ce compte."} action={detail.lmsCourses.length ? <button type="button" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]" onClick={onAssign}>Assigner une formation</button> : undefined} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((course) => {
            const enrolled = "enrolled" in course ? course.enrolled : 0;
            const badges = "badges" in course ? course.badges : 0;
            return (
              <article key={course.id} className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-4">
                <div className="mb-3 grid h-28 place-items-center rounded-3xl text-2xl font-extrabold" style={{ background: course.cover ? `center/cover url(${course.cover})` : "linear-gradient(135deg,#241C3E,#6E5BFF)" }}>{course.cover ? "" : initials(course.title)}</div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex gap-2 text-xs">
                    <span className="rounded-full bg-[#1A2340] px-2 py-1">{course.status === "draft" ? "À venir" : course.status === "archived" || course.status === "completed" ? "Terminée" : "En cours"}</span>
                    {course.format ? <span className="rounded-full bg-[#1A2340] px-2 py-1">{course.format}</span> : null}
                  </div>
                  {filter !== "lms" ? (
                    <CourseMenu orgId={detail.account?.id} courseId={course.id} onAssign={onAssign} />
                  ) : null}
                </div>
                <h3 className="mt-2 font-extrabold">{course.title}</h3>
                <p className="text-xs text-[#8A93AE]">{[course.format, course.duration].filter(Boolean).join(" · ") || "Formation Byound"}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <span className="rounded-2xl bg-[#0B1122] p-2">{enrolled}<br />Inscrits</span>
                  <span className="rounded-2xl bg-[#0B1122] p-2">0 / {enrolled || 0}<br />Terminé</span>
                  <span className="rounded-2xl bg-[#0B1122] p-2">{badges}<br />Badges</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BadgesTab({ detail, onCreate }: { detail: Detail; onCreate: () => void }) {
  const [filter, setFilter] = useState("delivered");
  const cards = detail.badges.filter((badge) => {
    if (filter === "revoked") return badge.revoked > 0;
    if (filter === "fix") return badge.toFix > 0;
    if (filter === "progress") return badge.inProgress > 0;
    return true;
  });
  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedFilter value={filter} onChange={setFilter} items={[
          { id: "delivered", label: "Délivrés", count: detail.assertions.length },
          { id: "progress", label: "En évaluation", count: detail.badges.reduce((sum, badge) => sum + badge.inProgress, 0) },
          { id: "fix", label: "À corriger", count: detail.badges.reduce((sum, badge) => sum + badge.toFix, 0) },
          { id: "revoked", label: "Révoqués", count: detail.badges.reduce((sum, badge) => sum + badge.revoked, 0) },
        ]} />
        <button type="button" onClick={onCreate} className="ml-auto rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white">Créer un Open Badge</button>
      </div>
      {cards.length === 0 && detail.assertions.length === 0 ? <EmptyState title="Aucun badge délivré pour l'instant." action={<button type="button" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]" onClick={onCreate}>Délivrer un premier badge</button>} /> : cards.length === 0 ? null : (
        <div className="grid gap-4 lg:grid-cols-3">
          {cards.map((badge) => (
            <article key={badge.id} className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-4">
              <div className="mx-auto max-w-[240px]"><MetalBadgeCard titre={badge.title} titulaire={detail.account?.name ?? "Byound"} date="" /></div>
              <p className="mt-3 text-sm">{badge.competencies} compétences</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <span className="rounded-2xl bg-[#163228] p-2 text-[#6BE39B]">{badge.delivered}<br />Délivrés</span>
                <span className="rounded-2xl bg-[#1A2340] p-2">{badge.inProgress}<br />En cours</span>
                <span className="rounded-2xl bg-[#3A3118] p-2 text-[#F2CF6B]">{badge.toFix}<br />À corriger</span>
              </div>
            </article>
          ))}
        </div>
      )}
      {detail.assertions.length > 0 ? (
        <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
          <h2 className="font-extrabold">Derniers badges délivrés</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {detail.assertions.slice(0, 8).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 border-t border-[#1A2340] pt-3">
                <span>
                  {item.holder} · {item.badge}
                  <span className="block text-xs text-[#8A93AE]">{new Date(item.issuedAt).toLocaleDateString("fr-FR")}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-[#1A2340] px-2 py-1 text-xs">{item.isPublic ? "Public" : "Privé"}</span>
                  <a className="text-xs text-[#8DB8FF]" href={`/badges/${item.id}`}>Vérifier</a>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function RevenueTab({ detail }: { detail: Detail }) {
  const [filter, setFilter] = useState("invoice");
  const [issueOpen, setIssueOpen] = useState(false);
  const [invoiceDossierId, setInvoiceDossierId] = useState<string | null>(null);
  const [previewQuote, setPreviewQuote] = useState<QuoteToInvoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<{
    id: string;
    number: string | null;
    amountCents: number;
    objectLabel: string;
  } | null>(null);
  const [quotes, setQuotes] = useState<QuoteToInvoice[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyDossierId, setBusyDossierId] = useState<string | null>(null);
  const orgId = detail.account?.id;
  const router = useRouter();
  const buyerKind = defaultBuyerKindForAccount({
    name: detail.account?.name,
    siret: detail.account?.siret,
  });

  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    void (async () => {
      const res = await fetch(`/api/super/comptes-clients/${orgId}/quotes`);
      const json = (await res.json().catch(() => ({}))) as { quotes?: QuoteToInvoice[] };
      if (!cancelled) setQuotes(json.quotes ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, [orgId, issueOpen]);

  async function createQuoteAndOpen(quote: QuoteToInvoice) {
    if (!orgId) return;
    setPreviewQuote(quote);
    if (quote.hasDevis) return;
    setBusyDossierId(quote.dossierId);
    setActionError(null);
    try {
      const res = await fetch(`/api/super/comptes-clients/${orgId}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dossierId: quote.dossierId }),
      });
      const json = (await res.json()) as { error?: string; quotes?: QuoteToInvoice[] };
      if (!res.ok) throw new Error(json.error || "Création du devis impossible");
      if (json.quotes) {
        setQuotes(json.quotes);
        const next = json.quotes.find((row) => row.dossierId === quote.dossierId);
        if (next) setPreviewQuote(next);
      }
      router.refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Création du devis impossible");
    } finally {
      setBusyDossierId(null);
    }
  }

  const billingQuotes = detail.documents.filter((doc) => doc.doc_type === "quote");
  const docs = detail.documents.filter((doc) => doc.doc_type === (filter === "invoice" ? "invoice" : filter === "quote" ? "quote" : "credit_note"));
  const csv = ["type,numero,date,ht,statut", ...detail.documents.map((doc) => [doc.doc_type, doc.number ?? "", doc.issued_at, (Number(doc.amount_ht_cents) / 100).toFixed(2), doc.status].join(","))].join("\n");
  const quoteCount = Math.max(billingQuotes.length, quotes.length);
  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedFilter value={filter} onChange={setFilter} items={[
          { id: "invoice", label: "Factures", count: detail.documents.filter((doc) => doc.doc_type === "invoice").length },
          { id: "quote", label: "Devis", count: quoteCount },
          { id: "credit", label: "Avoirs", count: detail.documents.filter((doc) => doc.doc_type === "credit_note").length },
        ]} />
        {orgId ? (
          <button
            type="button"
            onClick={() => setIssueOpen(true)}
            className="rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white"
          >
            Devis / facture
          </button>
        ) : null}
        <a className="ml-auto rounded-full border border-[#26304F] px-4 py-2 text-sm" href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`} download="chiffre-affaires.csv">Exporter CSV</a>
      </div>
      {actionError ? <p className="text-sm text-[#FF8A80]">{actionError}</p> : null}
      {previewQuote && orgId ? (
        <QuotePreviewModal
          orgId={orgId}
          quote={previewQuote}
          onClose={() => setPreviewQuote(null)}
          onCreated={(next) => {
            setQuotes(next);
            const updated = next.find((row) => row.dossierId === previewQuote.dossierId);
            if (updated) setPreviewQuote(updated);
            router.refresh();
          }}
          onConvertToInvoice={() => {
            setInvoiceDossierId(previewQuote.dossierId);
            setPreviewQuote(null);
            setIssueOpen(true);
          }}
        />
      ) : null}
      {previewInvoice && orgId ? (
        <InvoicePreviewModal
          orgId={orgId}
          invoiceId={previewInvoice.id}
          number={previewInvoice.number}
          amountCents={previewInvoice.amountCents}
          objectLabel={previewInvoice.objectLabel}
          onClose={() => setPreviewInvoice(null)}
        />
      ) : null}
      {issueOpen && orgId ? (
        <IssueInvoicePanel
          orgId={orgId}
          preselectedDossierId={invoiceDossierId}
          defaultBuyerKind={buyerKind}
          onClose={() => {
            setIssueOpen(false);
            setInvoiceDossierId(null);
          }}
        />
      ) : null}
      <RevenueBlock documents={detail.documents} fallbackCents={detail.account?.revenue12HtCents ?? 0} />
      {filter === "invoice" && quotes.length > 0 && docs.length === 0 ? (
        <p className="text-sm text-[#C9D2E8]">
          {quotes.length} formation{quotes.length > 1 ? "s" : ""} assignée
          {quotes.length > 1 ? "s" : ""} sans facture. Créez le devis, puis la facture.
        </p>
      ) : null}
      {filter === "quote" ? (
        quotes.length === 0 ? (
          <EmptyState title="Aucune formation à deviser sur ce compte." />
        ) : (
          <div className="overflow-hidden rounded-[28px] border border-[#1A2340] bg-[#111831]">
            <div className="grid grid-cols-[.6fr_1.4fr_.7fr_.7fr_.7fr_auto] px-4 py-3 text-[13px] text-[#6C7593]">
              <span>N°</span><span>Formation</span><span>Montant TTC</span><span>Devis</span><span>Facture</span><span />
            </div>
            {quotes.map((quote) => (
              <div
                key={quote.dossierId}
                className="grid cursor-pointer grid-cols-[.6fr_1.4fr_.7fr_.7fr_.7fr_auto] items-center gap-2 border-t border-[#1A2340] px-4 py-3 text-sm hover:bg-[#151c38]"
                onClick={() => void createQuoteAndOpen(quote)}
              >
                <span className="font-semibold text-[#8DB8FF]">{quote.quoteNumber || "—"}</span>
                <span>{quote.courseTitle}</span>
                <span>{quote.amountTtcCents > 0 ? formatEurosHt(quote.amountTtcCents) : quote.amountHtCents > 0 ? formatEurosHt(quote.amountHtCents) : "—"}</span>
                <span>{quote.hasDevis ? "Créé" : busyDossierId === quote.dossierId ? "Création…" : "À créer"}</span>
                <span>{quote.invoiceNumber || (quote.billedHtCents > 0 ? "Émise" : "—")}</span>
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    className="text-xs text-[#8DB8FF]"
                    onClick={(e) => {
                      e.stopPropagation();
                      void createQuoteAndOpen(quote);
                    }}
                  >
                    {quote.hasDevis ? "Voir" : busyDossierId === quote.dossierId ? "Création…" : "Créer"}
                  </button>
                  {orgId ? (
                    <a
                      className="text-xs text-[#8DB8FF]"
                      href={`/api/super/comptes-clients/${orgId}/quotes/pdf?dossierId=${encodeURIComponent(quote.dossierId)}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      PDF
                    </a>
                  ) : null}
                  {quote.hasDevis ? (
                    <button
                      type="button"
                      className="text-xs text-[#8DB8FF]"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInvoiceDossierId(quote.dossierId);
                        setIssueOpen(true);
                      }}
                    >
                      Facturer
                    </button>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        )
      ) : docs.length === 0 ? (
        <div className="space-y-3">
          <EmptyState title={filter === "credit" ? "Aucun avoir pour ce compte." : "Aucune facture pour ce compte."} />
          {filter === "invoice" && orgId ? (
            <button
              type="button"
              onClick={() => setIssueOpen(true)}
              className="rounded-full bg-[#6E5BFF] px-4 py-2 text-sm font-semibold text-white"
            >
              Créer une facture
            </button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[28px] border border-[#1A2340] bg-[#111831]">
          <div className="grid grid-cols-[.6fr_1.4fr_.7fr_.7fr_.7fr_auto] px-4 py-3 text-[13px] text-[#6C7593]">
            <span>N°</span><span>Objet</span><span>Émise le</span><span className="text-right">Montant TTC</span><span>Statut</span><span />
          </div>
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="grid cursor-pointer grid-cols-[.6fr_1.4fr_.7fr_.7fr_.7fr_auto] items-center gap-2 border-t border-[#1A2340] px-4 py-3 text-sm hover:bg-[#151c38]"
              onClick={() => {
                if (doc.doc_type === "invoice") {
                  setPreviewInvoice({
                    id: String(doc.id),
                    number: doc.number,
                    amountCents: documentTtcCents(doc),
                    objectLabel: String(doc.sale_type || doc.doc_type),
                  });
                }
              }}
            >
              <span>{doc.number || "—"}</span>
              <span>{doc.sale_type || doc.doc_type}</span>
              <span>{new Date(doc.issued_at).toLocaleDateString("fr-FR")}</span>
              <span className="text-right">{formatEuro(documentTtcCents(doc))}</span>
              <InvoiceStatus status={doc.status} paidByOpco={Number(doc.opco_ht_cents ?? 0) > 0 && Boolean(doc.paid_at)} />
              <span className="flex items-center gap-2">
                {orgId && doc.doc_type === "invoice" ? (
                  <>
                    <button
                      type="button"
                      className="text-xs text-[#8DB8FF]"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewInvoice({
                          id: String(doc.id),
                          number: doc.number,
                          amountCents: documentTtcCents(doc),
                          objectLabel: String(doc.sale_type || doc.doc_type),
                        });
                      }}
                    >
                      Voir
                    </button>
                    <a
                      className="text-xs text-[#8DB8FF]"
                      href={`/api/super/comptes-clients/${orgId}/invoices/${doc.id}/pdf`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      PDF
                    </a>
                  </>
                ) : null}
                {doc.doc_type === "invoice" && !doc.paid_at ? <Remind id={String(doc.id)} /> : null}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RevenueBlock({ documents, fallbackCents }: { documents: Detail["documents"]; fallbackCents: number }) {
  const [range, setRange] = useState<"3" | "12" | "all">("12");
  const summary = useMemo(() => {
    const now = new Date();
    const from = new Date(now);
    if (range === "3") from.setUTCMonth(from.getUTCMonth() - 3);
    else if (range === "12") from.setUTCMonth(from.getUTCMonth() - 12);
    else from.setUTCFullYear(from.getUTCFullYear() - 20);
    const docs: BillingDoc[] = documents.map((doc) => ({
      orgId: "current",
      docType: doc.doc_type as BillingDoc["docType"],
      status: doc.status as BillingDoc["status"],
      issuedAt: doc.issued_at,
      dueAt: doc.due_at,
      paidAt: doc.paid_at,
      amountHtCents: documentTtcCents(doc),
      saleType: (doc.sale_type as BillingDoc["saleType"]) ?? null,
      opcoHtCents: Number(doc.opco_ht_cents ?? 0),
    }));
    return summarizeRevenue(docs, [{ id: "current", kind: "client", status: "active" }], from.toISOString(), now.toISOString(), "current", now.toISOString());
  }, [documents, range]);
  const hasInvoices = documents.some((doc) => doc.doc_type === "invoice");
  const amount = hasInvoices ? summary.periodHtCents : range === "12" ? fallbackCents : 0;
  return (
    <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#8A93AE]">Chiffre d'affaires TTC</p>
          <p className="text-3xl font-extrabold">{formatEurosHt(amount)}</p>
          {hasInvoices ? <p className="text-sm text-[#6BE39B]">{formatEuroDelta(summary.deltaHtCents)}</p> : null}
        </div>
        <SegmentedFilter value={range} onChange={(id) => setRange(id as "3" | "12" | "all")} items={[{ id: "3", label: "3 mois" }, { id: "12", label: "12 mois" }, { id: "all", label: "Total" }]} />
      </div>
      {hasInvoices ? (
        <>
          <div className="mt-4 flex h-24 items-end gap-2">
            {summary.byMonth.map((month) => {
              const max = Math.max(...summary.byMonth.map((item) => item.htCents), 1);
              const current = month.month === new Date().toISOString().slice(0, 7);
              return <span key={month.month} className="flex-1 rounded-t-lg" style={{ height: `${Math.max(8, (month.htCents / max) * 100)}%`, background: current ? "repeating-linear-gradient(135deg,#6E5BFF,#6E5BFF 4px,#241C3E 4px,#241C3E 8px)" : "#6E5BFF" }} title={month.month} />;
            })}
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <KpiCard label="Encaissé" value={formatEurosHt(summary.collectedHtCents)} />
            <KpiCard label="À encaisser" value={formatEurosHt(summary.outstandingHtCents)} />
            <KpiCard label="Devis en cours" value={formatEurosHt(summary.quotesHtCents)} />
            <KpiCard label="Financé par l'OPCO" value={formatEurosHt(summary.opcoHtCents)} />
          </div>
        </>
      ) : <p className="mt-4 text-sm text-[#8A93AE]">0 € TTC. Aucune facture n'est rattachée à ce compte.</p>}
    </section>
  );
}

function SaasOffersTab({ orgId, modules }: { orgId: string; modules: string[] }) {
  const initialFeatures = ["beyond_rh", "beyond_connect", "beyond_lms", "beyond_care"].map((feature_key) => ({
    feature_key,
    is_enabled:
      feature_key === "beyond_care"
        ? modules.includes("beyond_care") || modules.includes("mental_health_tracking")
        : modules.includes(feature_key),
  }));

  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
        <h2 className="text-lg font-extrabold">Accès SaaS du compte</h2>
        <p className="mt-1 max-w-2xl text-sm text-[#8A93AE]">
          Ouvrez ou fermez Dashboard RH, LMS et Recrutement indépendamment du paiement Stripe
          (prélèvement, SEPA, facture hors plateforme). Les collaborateurs n&apos;y accèdent que si le
          produit est ouvert ici.
        </p>
        <div className="mt-4 [&_div]:border-[#26304F] [&_div]:bg-[#0B1122] [&_p.text-sm]:text-white [&_p.text-xs]:text-[#8A93AE]">
          <OrganizationFeaturesPanel orgId={orgId} initialFeatures={initialFeatures} />
        </div>
      </section>
      <SuperPulseToggle orgId={orgId} />
    </div>
  );
}

function AccountManagerPicker({
  detail,
  onNotice,
}: {
  detail: Detail;
  onNotice: (message: string | null) => void;
}) {
  const router = useRouter();
  const account = detail.account;
  const managers = detail.staffManagers ?? [];
  const [value, setValue] = useState(account?.accountManagerId ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValue(account?.accountManagerId ?? "");
  }, [account?.accountManagerId]);

  if (!account) return null;

  async function save(nextId: string) {
    const previous = value;
    setValue(nextId);
    setSaving(true);
    onNotice(null);
    try {
      const response = await fetch(`/api/super/comptes-clients/${account.id}/account-manager`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountManagerId: nextId || null }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setValue(previous);
        onNotice(payload.error || "Impossible d'assigner le chargé de compte.");
        return;
      }
      const label = payload.accountManagerName || managers.find((item) => item.id === nextId)?.name;
      if (!nextId) onNotice("Chargé de compte retiré.");
      else if (payload.emailSent) onNotice(`Chargé de compte : ${label} — e-mail d'assignation envoyé.`);
      else onNotice(label ? `Chargé de compte : ${label}` : "Chargé de compte mis à jour.");
      router.refresh();
    } catch {
      setValue(previous);
      onNotice("Impossible d'assigner le chargé de compte.");
    } finally {
      setSaving(false);
    }
  }

  const selected = managers.find((manager) => manager.id === value) ?? null;
  const label = selected?.name || "Non assigné";

  return (
    <label className="relative inline-flex max-w-full cursor-pointer items-center gap-2 rounded-full border border-[#3A4668] bg-[#151C33] py-1.5 pl-1.5 pr-3 text-[#E8ECF8]">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1A2744] text-[10px] font-extrabold text-[#8DB8FF]">
        {selected ? initials(selected.name) : "?"}
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] leading-none text-[#9AA3BD]">Chargé de compte</span>
        <span className="mt-0.5 block truncate text-xs font-semibold text-[#F2F4FA]">
          {label} ▾
        </span>
      </span>
      <select
        className="absolute inset-0 cursor-pointer opacity-0"
        value={value}
        disabled={saving || managers.length === 0}
        onChange={(event) => {
          void save(event.target.value);
        }}
        aria-label="Choisir le chargé de compte"
      >
        <option value="">Non assigné</option>
        {managers.map((manager) => (
          <option key={manager.id} value={manager.id}>
            {manager.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function JournalTab({ detail, name }: { detail: Detail; name: string }) {
  const emails = detail.outboundEmails ?? [];
  const actions = detail.activity ?? [];
  if (!emails.length && !actions.length) {
    return <div className="mt-5"><EmptyState title="Aucune action ni e-mail enregistré pour ce compte." /></div>;
  }
  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
        <h2 className="text-lg font-extrabold">E-mails envoyés</h2>
        <p className="mt-1 text-sm text-[#8A93AE]">
          Devis, conventions, convocations, factures, présentations… avec indicateur d&apos;ouverture.
        </p>
        <OutboundEmailList items={emails} />
      </section>
      <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
        <h2 className="text-lg font-extrabold">Actions</h2>
        <p className="mt-1 text-sm text-[#8A93AE]">Qui a fait quoi, du plus récent au plus ancien.</p>
        <AccountActivityTimeline items={actions} accountName={name} />
      </section>
    </div>
  );
}

function openBadge(email: NonNullable<Detail["outboundEmails"]>[number]) {
  if (email.status === "ouvert" || email.openedAt) {
    return {
      label: email.tracked ? "Ouvert" : "Lien ouvert",
      bg: "#163228",
      fg: "#6BE39B",
      detail: email.openedAt
        ? new Date(email.openedAt).toLocaleString("fr-FR")
        : null,
    };
  }
  if (email.status === "rejeté") {
    return { label: "Rejeté", bg: "#3A1820", fg: "#FF8A9B", detail: null };
  }
  if (email.status === "délivré" || email.deliveredAt) {
    return { label: "Non ouvert", bg: "#3A3118", fg: "#F2CF6B", detail: "Délivré" };
  }
  if (!email.tracked) {
    return { label: "Ouverture non suivie", bg: "#1A2340", fg: "#8A93AE", detail: null };
  }
  return { label: "Non ouvert", bg: "#3A3118", fg: "#F2CF6B", detail: "Envoyé" };
}

function OutboundEmailList({ items }: { items: NonNullable<Detail["outboundEmails"]> }) {
  if (!items.length) {
    return <p className="mt-4 text-sm text-[#8A93AE]">Aucun e-mail enregistré pour l&apos;instant.</p>;
  }
  return (
    <ul className="mt-4 space-y-3">
      {items.map((email) => {
        const badge = openBadge(email);
        return (
          <li
            key={email.id}
            className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#26304F] bg-[#0B1122] px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#1A2340] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#C4B8FF]">
                  {email.label}
                </span>
                <span className="text-sm font-semibold text-white">{email.subject}</span>
              </div>
              <p className="mt-1 text-sm text-[#C9D2E8]">
                À {email.toEmail} · {new Date(email.sentAt).toLocaleString("fr-FR")}
              </p>
            </div>
            <div className="text-right">
              <span
                className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                style={{ background: badge.bg, color: badge.fg }}
              >
                {badge.label}
              </span>
              {badge.detail ? (
                <p className="mt-1 text-[11px] text-[#8A93AE]">{badge.detail}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function CourseMenu({ orgId, courseId, onAssign }: { orgId: string | undefined; courseId: string; onAssign: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative">
      <button type="button" aria-label="Actions de la formation" onClick={() => setOpen((value) => !value)}>⋯</button>
      {open ? (
        <span className="absolute right-0 z-10 mt-1 w-48 rounded-2xl border border-[#26304F] bg-[#0B1122] p-2 text-xs">
          <button type="button" className="block w-full rounded-xl px-2 py-1 text-left" onClick={onAssign}>Ajouter des participants</button>
          <span className="block px-2 py-1 text-[#8A93AE]" title="Aucune session planifiée pour cette formation">Émargements</span>
          <button type="button" className="block w-full rounded-xl px-2 py-1 text-left" onClick={() => {
            if (!orgId) return;
            void fetch(`/api/super/comptes-clients/${orgId}/assign-course`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "remove", courseId }) }).then(() => router.refresh());
            setOpen(false);
          }}>Retirer du compte</button>
        </span>
      ) : null}
    </span>
  );
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "B";
}

function InvoiceStatus({ status, paidByOpco }: { status: string; paidByOpco: boolean }) {
  const label = paidByOpco ? "Payée par l'OPCO" : status === "paid" ? "Payée" : status === "overdue" ? "En retard" : status === "issued" ? "À échéance" : status;
  const color = paidByOpco ? "#C4B8FF" : status === "paid" ? "#6BE39B" : status === "overdue" ? "#FF8A9B" : "#F2CF6B";
  return <span style={{ color }}>{label}</span>;
}

function Remind({ id }: { id: string }) {
  const [label, setLabel] = useState("Envoyer un rappel");
  return <button type="button" className="rounded-full border border-[#26304F] px-3 py-1 text-xs" onClick={async () => {
    const response = await fetch(`/api/super/comptes-clients/remind/${id}`, { method: "POST" });
    setLabel(response.ok ? "Rappel envoyé" : "Rappel impossible");
  }}>{label}</button>;
}

function InvitePanel({
  orgId,
  courses,
  prefill,
  onClose,
  onDone,
}: {
  orgId: string;
  courses: Detail["lmsCourses"];
  prefill?: { firstName?: string; lastName?: string; email?: string } | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [firstName, setFirstName] = useState(formatPersonName(prefill?.firstName) || "");
  const [lastName, setLastName] = useState(formatPersonName(prefill?.lastName) || "");
  const [email, setEmail] = useState(prefill?.email || "");
  const [role, setRole] = useState("learner");
  const [courseId, setCourseId] = useState("");
  return (
    <SidePanel title="Inviter" onClose={onClose}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        const response = await fetch(`/api/super/comptes-clients/${orgId}/invite`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: formatPersonName(firstName),
            lastName: formatPersonName(lastName),
            email,
            role,
            courseId: courseId || undefined,
          }),
        });
        const json = (await response.json()) as { error?: string };
        if (!response.ok) return onDone(json.error || "Invitation impossible");
        onDone(courseId ? "Invitation envoyée. La formation est assignée si la personne a déjà un compte." : "Invitation envoyée.");
        onClose();
      }}>
        <Field label="E-mail"><input required type="text" inputMode="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} /></Field>
        <Field label="Prénom"><input required value={firstName} onChange={(event) => setFirstName(event.target.value)} onBlur={() => setFirstName(formatPersonName(firstName))} className={fieldClass} /></Field>
        <Field label="Nom"><input required value={lastName} onChange={(event) => setLastName(event.target.value)} onBlur={() => setLastName(formatPersonName(lastName))} className={fieldClass} /></Field>
        <Field label="Rôle"><select value={role} onChange={(event) => setRole(event.target.value)} className={fieldClass}><option value="learner">Collaborateur</option><option value="admin">Administrateur</option><option value="tutor">Tuteur</option></select></Field>
        <Field label="Formation LMS à assigner"><select value={courseId} onChange={(event) => setCourseId(event.target.value)} className={fieldClass}><option value="">Aucune</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></Field>
        <button type="submit" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]">Envoyer l'invitation</button>
      </form>
    </SidePanel>
  );
}

function AssignPanel({ orgId, courses, people, onClose, onDone }: { orgId: string; courses: Detail["lmsCourses"]; people: Detail["people"]; onClose: () => void; onDone: (message: string) => void }) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<"members" | "company">("members");
  const [saving, setSaving] = useState(false);
  const participants = people.filter((person) => !person.invited && !person.userId.startsWith("employee:"));
  return (
    <SidePanel title="Accès LMS" onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!courseId) return;
          setSaving(true);
          try {
            if (mode === "company") {
              const grantLms = await fetch(`/api/super/comptes-clients/${orgId}/grant-lms`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ courseId }),
              });
              const grantJson = (await grantLms.json().catch(() => ({}))) as { error?: string };
              if (!grantLms.ok) {
                onDone(grantJson.error || "Mise à disposition impossible");
                return;
              }
              onDone("Formation disponible dans Parcours (dashboard entreprise).");
              onClose();
              return;
            }
            const response = await fetch(`/api/super/comptes-clients/${orgId}/assign-course`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ courseId, userIds: selected }),
            });
            const json = (await response.json()) as { error?: string; created?: number };
            onDone(response.ok ? `${json.created ?? 0} inscription(s) créée(s).` : json.error || "Assignation impossible");
            if (response.ok) onClose();
          } finally {
            setSaving(false);
          }
        }}
      >
        <Field label="Formation LMS">
          <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className={fieldClass}>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </Field>
        <div className="mb-3 grid gap-2">
          <label className="flex items-start gap-2 rounded-2xl border border-[#26304F] bg-[#111831] p-3 text-sm">
            <input type="radio" checked={mode === "members"} onChange={() => setMode("members")} className="mt-1" />
            <span>
              <span className="font-semibold">Assigner à des collaborateurs</span>
              <span className="mt-0.5 block text-xs text-[#8A93AE]">Accès immédiat pour les profils sélectionnés.</span>
            </span>
          </label>
          <label className="flex items-start gap-2 rounded-2xl border border-[#26304F] bg-[#111831] p-3 text-sm">
            <input type="radio" checked={mode === "company"} onChange={() => setMode("company")} className="mt-1" />
            <span>
              <span className="font-semibold">Mettre à disposition du compte</span>
              <span className="mt-0.5 block text-xs text-[#8A93AE]">
                Visible dans Parcours sur le dashboard entreprise, pour assignation interne.
              </span>
            </span>
          </label>
        </div>
        {mode === "members" ? (
          <>
            <p className="mb-2 text-sm text-[#8A93AE]">Participants</p>
            <div className="mb-4 max-h-48 space-y-1 overflow-auto">
              {participants.length === 0 ? (
                <p className="text-sm text-[#8A93AE]">Aucun collaborateur actif avec compte.</p>
              ) : (
                participants.map((person) => (
                  <label key={person.userId} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.includes(person.userId)}
                      onChange={(event) =>
                        setSelected((current) =>
                          event.target.checked
                            ? [...current, person.userId]
                            : current.filter((id) => id !== person.userId),
                        )
                      }
                    />
                    {person.name}
                  </label>
                ))
              )}
            </div>
          </>
        ) : null}
        <button
          type="submit"
          disabled={saving || !courseId || (mode === "members" && selected.length === 0)}
          className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E] disabled:opacity-50"
        >
          {mode === "company" ? "Mettre à disposition" : "Assigner"}
        </button>
      </form>
    </SidePanel>
  );
}

function BadgePanel({ orgId, onClose, onDone }: { orgId: string; onClose: () => void; onDone: (message: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  return (
    <SidePanel title="Créer un Open Badge" onClose={onClose}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        const response = await fetch(`/api/super/comptes-clients/${orgId}/badge`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description }) });
        const json = (await response.json()) as { error?: string };
        onDone(response.ok ? "Badge créé pour ce compte." : json.error || "Création impossible");
        if (response.ok) onClose();
      }}>
        <Field label="Nom"><input required value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} /></Field>
        <Field label="Description"><textarea value={description} onChange={(event) => setDescription(event.target.value)} className={`${fieldClass} min-h-24`} /></Field>
        <button type="submit" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]">Créer le badge</button>
      </form>
    </SidePanel>
  );
}

function ImportPanel({ orgId, onClose, onDone }: { orgId: string; onClose: () => void; onDone: (message: string) => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rows, setRows] = useState<Array<Record<string, string>>>([]);
  const [mapping, setMapping] = useState({ firstName: "", lastName: "", email: "" });
  const [errors, setErrors] = useState<Array<{ line: number; message: string }>>([]);
  const headers = Object.keys(rows[0] ?? {});
  return (
    <SidePanel title="Importer des membres" onClose={onClose}>
      {step === 1 ? (
        <label className="grid h-40 cursor-pointer place-items-center rounded-[28px] border border-dashed border-[#26304F] text-sm text-[#8A93AE]">
          Déposer un fichier .csv ou .xlsx
          <input type="file" accept=".csv,.xlsx" className="hidden" onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const book = XLSX.read(await file.arrayBuffer(), { type: "array" });
            const sheet = book.Sheets[book.SheetNames[0] ?? ""];
            const parsed = XLSX.utils.sheet_to_json<Record<string, string>>(sheet ?? {}, { defval: "" });
            setRows(parsed);
            const keys = Object.keys(parsed[0] ?? {});
            setMapping({
              firstName: keys.find((key) => /pr[eé]nom|first/i.test(key)) ?? keys[0] ?? "",
              lastName: keys.find((key) => /nom|last/i.test(key) && !/pr[eé]nom/i.test(key)) ?? "",
              email: keys.find((key) => /mail/i.test(key)) ?? "",
            });
            setStep(2);
          }} />
        </label>
      ) : null}
      {step === 2 ? (
        <form onSubmit={(event) => { event.preventDefault(); setStep(3); }}>
          {(["firstName", "lastName", "email"] as const).map((key) => (
            <Field key={key} label={key === "email" ? "E-mail" : key === "firstName" ? "Prénom" : "Nom"}>
              <select value={mapping[key]} onChange={(event) => setMapping((current) => ({ ...current, [key]: event.target.value }))} className={fieldClass}>{headers.map((header) => <option key={header}>{header}</option>)}</select>
            </Field>
          ))}
          <button type="submit" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]">Voir l'aperçu</button>
        </form>
      ) : null}
      {step === 3 ? (
        <form onSubmit={async (event) => {
          event.preventDefault();
          const payload = rows.map((row) => ({ firstName: row[mapping.firstName], lastName: row[mapping.lastName], email: row[mapping.email] }));
          const response = await fetch(`/api/super/comptes-clients/${orgId}/import`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: payload }) });
          const json = (await response.json()) as { created?: number; errors?: Array<{ line: number; message: string }>; error?: string };
          setErrors(json.errors ?? []);
          onDone(response.ok ? `${json.created ?? 0} membres importés.` : json.error || "Import impossible");
          if (response.ok && !(json.errors ?? []).length) onClose();
        }}>
          <ul className="mb-3 max-h-40 overflow-auto text-xs text-[#C9D2E8]">{rows.slice(0, 8).map((row, index) => <li key={index}>{row[mapping.firstName]} {row[mapping.lastName]} · {row[mapping.email]}</li>)}</ul>
          {errors.map((error) => <p key={`${error.line}-${error.message}`} className="text-sm text-[#FF8A9B]">Ligne {error.line} : {error.message}</p>)}
          <button type="submit" className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]">Confirmer l'import</button>
        </form>
      ) : null}
    </SidePanel>
  );
}

