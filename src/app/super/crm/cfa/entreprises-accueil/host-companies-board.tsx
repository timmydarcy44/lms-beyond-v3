"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/control/chrome";
import { PageTitle, TestToggle, ViewSwitch } from "@/components/control/cfa-board-chrome";
import { getCfaSpecializationLabel } from "@/lib/cfa-applications";
import { formatCompanyName, formatPersonName } from "@/lib/cfa/format-org-name";
import { cfaHostCompanyHref, hostStageFromStatus } from "@/lib/cfa/host-company-stages";
import { looksLikeTestAccount } from "@/lib/control/test-account";

type HostCompany = {
  id: string;
  company_name: string;
  siret: string | null;
  city: string | null;
  email: string | null;
  contact_name: string | null;
  contact_first_name: string | null;
  contact_last_name: string | null;
  apprentices_wanted?: number | null;
  apprentices_recruited?: number | null;
  apprentice_track_1?: string | null;
  organization_id?: string | null;
  status?: string | null;
};

type ViewMode = "card" | "list";

const AVATAR_GRADIENTS = [
  ["#6E5BFF", "#2A1E8F"],
  ["#14836E", "#0B3B36"],
  ["#2F6FD6", "#0E2A5C"],
  ["#B65BFF", "#3B1466"],
  ["#C9A227", "#5A4510"],
] as const;

function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function avatarGradient(id: string) {
  const [a, b] = AVATAR_GRADIENTS[hashId(id) % AVATAR_GRADIENTS.length]!;
  return `linear-gradient(135deg, ${a}, ${b})`;
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

function isTestCompany(company: HostCompany) {
  return looksLikeTestAccount({ email: company.email, name: company.company_name });
}

function contactLabel(company: HostCompany) {
  return formatPersonName(
    [company.contact_first_name, company.contact_last_name].filter(Boolean).join(" ") ||
      company.contact_name ||
      "",
  );
}

function readUrl(): { view: ViewMode; q: string; showTest: boolean } {
  if (typeof window === "undefined") return { view: "card", q: "", showTest: false };
  const url = new URL(window.location.href);
  return {
    view: url.searchParams.get("view") === "list" ? "list" : "card",
    q: url.searchParams.get("q") || "",
    showTest: url.searchParams.get("test") === "1",
  };
}

function writeUrl(state: { view: ViewMode; q: string; showTest: boolean }) {
  const url = new URL(window.location.href);
  if (state.view === "card") url.searchParams.delete("view");
  else url.searchParams.set("view", state.view);
  if (!state.q.trim()) url.searchParams.delete("q");
  else url.searchParams.set("q", state.q);
  if (!state.showTest) url.searchParams.delete("test");
  else url.searchParams.set("test", "1");
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}

export function HostCompaniesBoard() {
  const router = useRouter();
  const initial = readUrl();
  const [companies, setCompanies] = useState<HostCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(initial.q);
  const [view, setView] = useState<ViewMode>(initial.view);
  const [showTest, setShowTest] = useState(initial.showTest);

  useEffect(() => {
    void fetch("/api/super-admin/crm/cfa/companies", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (json.error) throw new Error(json.error);
        setCompanies(Array.isArray(json.companies) ? json.companies : []);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Chargement impossible"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    writeUrl({ view, q: query, showTest });
  }, [view, query, showTest]);

  const hosts = useMemo(
    () => companies.filter((company) => hostStageFromStatus(company.status) === "recruited"),
    [companies],
  );
  const testCount = hosts.filter(isTestCompany).length;
  const visible = useMemo(() => {
    const base = showTest ? hosts : hosts.filter((company) => !isTestCompany(company));
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((company) => {
      const hay = `${company.company_name} ${contactLabel(company)} ${company.email ?? ""} ${company.city ?? ""} ${company.siret ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [hosts, showTest, query]);

  function openCompany(company: HostCompany) {
    router.push(cfaHostCompanyHref(company));
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-5 px-6 py-8 text-[#F2F4FA]">
      <PageTitle
        title="Entreprises d'accueil"
        subtitle={`${(showTest ? hosts : hosts.filter((c) => !isTestCompany(c))).length} entreprise${hosts.length > 1 ? "s" : ""} ayant recruté`}
        actions={
          <ViewSwitch
            value={view}
            onChange={setView}
            options={[
              { id: "card", label: "Cartes" },
              { id: "list", label: "Liste" },
            ]}
          />
        }
      />

      {error ? <p className="text-sm text-[#FF8A9B]">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher une entreprise d’accueil"
          className="h-9 min-w-[240px] flex-1 rounded-full border border-[#26304F] bg-[#0B1122] px-4 text-sm text-[#EEF1F8] outline-none"
        />
        <TestToggle checked={showTest} count={testCount} onChange={setShowTest} />
      </div>

      {loading ? <div className="h-28 animate-pulse rounded-[26px] bg-[#111831]" /> : null}

      {!loading && visible.length === 0 ? (
        <EmptyState
          title={hosts.length === 0 ? "Aucune entreprise d’accueil pour l’instant" : "Aucun résultat"}
          action={
            <button
              type="button"
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0A0F1E]"
              onClick={() => router.push("/super/crm/cfa/entreprises")}
            >
              Ouvrir Prospect entreprise
            </button>
          }
        />
      ) : null}

      {!loading && visible.length > 0 && view === "list" ? (
        <div className="overflow-hidden rounded-[24px] border border-[#1A2340] bg-[#111831]">
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_110px] gap-3 px-[22px] py-3 text-[12.5px] font-extrabold text-[#6C7593]">
            <span>Entreprise</span>
            <span>Contact</span>
            <span>Cursus</span>
            <span>Alternants</span>
          </div>
          {visible.map((company) => {
            const name = formatCompanyName(company.company_name);
            const recruited = company.apprentices_recruited ?? 0;
            return (
              <button
                key={company.id}
                type="button"
                onClick={() => openCompany(company)}
                className="grid w-full grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_110px] items-center gap-3 border-t border-[#1A2340] px-[22px] py-[16px] text-left hover:bg-[#1A2340]"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-extrabold">{name}</span>
                  <span className="block truncate text-xs text-[#9AA3BD]">
                    {[company.city, company.organization_id ? "Compte client B2B" : null].filter(Boolean).join(" · ") ||
                      "Entreprise d’accueil"}
                  </span>
                </span>
                <span className="truncate text-sm text-[#C9D2E8]">{contactLabel(company) || "—"}</span>
                <span className="truncate text-sm text-[#C9D2E8]">
                  {company.apprentice_track_1 ? getCfaSpecializationLabel(company.apprentice_track_1) : "—"}
                </span>
                <span className="text-sm font-semibold text-[#5EDCC3]">{recruited}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {!loading && visible.length > 0 && view === "card" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((company) => {
            const name = formatCompanyName(company.company_name);
            const recruited = company.apprentices_recruited ?? 0;
            return (
              <button
                key={company.id}
                type="button"
                onClick={() => openCompany(company)}
                className="rounded-[22px] border border-[#1A2340] bg-[#111831] p-4 text-left hover:border-[#6E5BFF]"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] text-sm font-extrabold text-white"
                    style={{ background: avatarGradient(company.id) }}
                  >
                    {initials(name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-extrabold">{name}</p>
                    <p className="truncate text-xs text-[#9AA3BD]">
                      {[company.city, company.apprentice_track_1 ? getCfaSpecializationLabel(company.apprentice_track_1) : null]
                        .filter(Boolean)
                        .join(" · ") || "Entreprise d’accueil"}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[#1A2340] px-2.5 py-1 font-semibold text-[#C9D2E8]">
                    {recruited} alternant{recruited > 1 ? "s" : ""}
                  </span>
                  {company.organization_id ? (
                    <span className="rounded-full bg-[#6E5BFF]/20 px-2.5 py-1 font-semibold text-[#C4BAFF]">
                      Compte client
                    </span>
                  ) : null}
                </div>
                {contactLabel(company) ? (
                  <p className="mt-2 truncate text-xs text-[#9AA3BD]">{contactLabel(company)}</p>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
