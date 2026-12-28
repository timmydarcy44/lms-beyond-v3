"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Copy,
  Heart,
  Lock,
  Mail,
  MapPin,
  MoreHorizontal,
  Phone,
  Sparkles,
} from "lucide-react";
import { AppleSuccessOverlay } from "@/components/expert/apple-success-overlay";
import { stripAiMarkup } from "@/lib/ai/strip-markup";
import { sessionMatchesRdv } from "@/lib/care/appointment-label";
import { ageFromBirthDate, genderLabel } from "@/lib/expert/care-client-csv";
import { CLIENT_KIND_LABEL, parseClientFicheTab, type ClientFicheHistory, type ClientFicheSession, type ClientFicheTab, type ClientKind } from "@/lib/care/client-fiche-model";
import { formatPhoneFr } from "@/lib/care/format-phone-fr";
import { praticienPaths } from "@/lib/care/dashboard-paths";
import { careTestTitle } from "@/lib/expert/care-result-view";
import { summarizeCareTest } from "@/lib/expert/care-test-summary";
import { BYOUND_CARE_TESTS } from "@/lib/expert/care-tests";

type Client = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  address_line?: string | null;
  postal_code?: string | null;
  city?: string | null;
  follow_up?: string | null;
  child_one_first_name?: string | null;
  notes?: string | null;
  created_at: string;
  archived_at: string | null;
  client_kind: ClientKind;
  followed_first_name: string | null;
  no_show_count?: number;
  gender?: string | null;
  birth_date?: string | null;
  email_2?: string | null;
  phone_2?: string | null;
  country?: string | null;
  provenance?: string | null;
  communication?: string | null;
  last_reason?: string | null;
  last_place?: string | null;
  appointments_done?: number;
  appointments_upcoming?: number;
  cancellations_pro?: number;
  cancellations_patient?: number;
  last_appointment_at?: string | null;
  next_appointment_at?: string | null;
  waitlisted?: boolean;
  care_started_at?: string | null;
  blacklisted_at?: string | null;
};

type ResponseRow = {
  id: string;
  test_slug: string;
  score: number | null;
  score_label: string | null;
  synthesis: string | null;
  answers: Record<string, unknown> | null;
  submitted_at: string;
};

type Invite = { id: string; test_slug: string; sent_at: string | null; completed_at: string | null };
type Invoice = { id: string; amount_cents: number; designation: string; status: string; sent_at: string | null; created_at: string; document_name?: string | null };

type Payload = {
  client: Client;
  responses: ResponseRow[];
  invites: Invite[];
  invoices: Invoice[];
  sessions: ClientFicheSession[];
  upcoming: ClientFicheSession | null;
  stats: { sessionsDone: number; testsDone: number; toInvoiceCents: number };
  space: { status: "offline" | "invited" | "connected"; invitedAt: string | null };
  history: ClientFicheHistory[];
};

const card = "rounded-[26px] border border-[#2E2830] bg-[#151217]";
const primary =
  "inline-flex h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#E9B8C2] to-[#D99AA8] px-4 text-sm font-extrabold text-[#2A1D24] disabled:opacity-40";
const secondary =
  "inline-flex h-11 items-center justify-center rounded-full border border-[#2E2830] bg-[#1B171D] px-4 text-sm font-extrabold text-[#F4EEF1]";

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "C") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function dayParts(iso: string) {
  const date = new Date(iso);
  const tz = { timeZone: "Europe/Paris" };
  const long = date.toLocaleDateString("fr-FR", { ...tz, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return {
    dow: date.toLocaleDateString("fr-FR", { ...tz, weekday: "short" }).replace(".", "").toLocaleUpperCase("fr-FR"),
    num: date.toLocaleDateString("fr-FR", { ...tz, day: "numeric" }),
    month: date.toLocaleDateString("fr-FR", { ...tz, month: "short" }).replace(".", "").toLocaleUpperCase("fr-FR"),
    time: date.toLocaleTimeString("fr-FR", { ...tz, hour: "2-digit", minute: "2-digit" }),
    short: date.toLocaleDateString("fr-FR", { ...tz, day: "2-digit", month: "2-digit" }),
    dayMonth: date.toLocaleDateString("fr-FR", { ...tz, day: "numeric", month: "long" }),
    long: long.charAt(0).toUpperCase() + long.slice(1),
  };
}

function copy(value: string) {
  void navigator.clipboard.writeText(value).then(
    () => toast.success("Copié"),
    () => toast.error("Copie impossible"),
  );
}

export function CareClientFiche({ clientId }: { clientId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const tab = parseClientFicheTab(search.get("onglet"));
  const rdvParam = search.get("rdv");
  const rdvAt = search.get("at");
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [openTestId, setOpenTestId] = useState<string | null>(null);
  const [rdvOpen, setRdvOpen] = useState(Boolean(rdvParam));
  const notesTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = async () => {
    const res = await fetch(`/api/expert/care/clients/${clientId}`, { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Fiche introuvable");
      return;
    }
    setData(json as Payload);
    setNotes(json.client?.notes ?? "");
    setError(null);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  useEffect(() => {
    if (rdvParam) setRdvOpen(true);
  }, [rdvParam]);

  const setTab = (next: ClientFicheTab) => {
    const params = new URLSearchParams(search.toString());
    if (next === "apercu") params.delete("onglet");
    else params.set("onglet", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const patch = async (body: Record<string, unknown>) => {
    const res = await fetch(`/api/expert/care/clients/${clientId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Enregistrement impossible");
    if (json.client) setData(json as Payload);
    else await load();
  };

  const saveNotes = (value: string) => {
    setNotes(value);
    setSaved("saving");
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(() => {
      void patch({ notes: value })
        .then(() => setSaved("saved"))
        .catch((err: unknown) => {
          setSaved("idle");
          toast.error(err instanceof Error ? err.message : "Notes impossibles à enregistrer");
        });
    }, 800);
  };

  const sendTest = async (slug: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/expert/care/tests/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, testSlug: slug }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
      setTestOpen(false);
      setSuccess("Test envoyé");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  };

  const makeSynthesis = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/expert/care/synthese", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Synthèse impossible");
      setSuccess("Synthèse générée");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Synthèse impossible");
    } finally {
      setBusy(false);
    }
  };

  if (error && !data) {
    return (
      <div className="px-4 py-10 text-sm text-[#A79AA3]">
        {error}
      </div>
    );
  }
  if (!data) {
    return <div className="px-4 py-10 text-sm text-[#A79AA3]">Chargement de la fiche…</div>;
  }

  const client = data.client;
  const name = [client.first_name, client.last_name].filter(Boolean).join(" ").trim() || client.email;
  const address = [client.address_line, [client.postal_code, client.city].filter(Boolean).join(" "), client.country].filter(Boolean).join(", ");
  const phone = formatPhoneFr(client.phone);
  const sessionCount = data.sessions.length;
  const tabs: Array<{ id: ClientFicheTab; label: string }> = [
    { id: "apercu", label: "Vue d’ensemble" },
    { id: "seances", label: `Séances ${sessionCount}` },
    { id: "tests", label: "Tests" },
    { id: "documents", label: "Documents et factures" },
  ];

  return (
    <div className="relative min-h-[calc(100vh-2rem)] overflow-hidden bg-[#0C0A0E] px-4 py-6 sm:px-8">
      <div
        className="pointer-events-none absolute -right-24 -top-28 h-[420px] w-[420px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(233,184,194,0.13) 0%, rgba(12,10,14,0) 70%)" }}
        aria-hidden
      />
      <AppleSuccessOverlay open={Boolean(success)} title={success ?? ""} onClose={() => setSuccess(null)} />

      <header className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[24px] bg-gradient-to-br from-[#E9B8C2] to-[#D99AA8] text-xl font-extrabold text-[#2A1D24]">
            {initialsOf(name)}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#A79AA3]">
              <Link href={praticienPaths.dossiers} className="hover:text-[#E9B8C2]">Mes clients</Link>
              {" › Fiche"}
            </p>
            <h1 className="mt-1 truncate text-[32px] font-extrabold leading-none tracking-tight text-[#F4EEF1] min-[760px]:text-[40px]">
              {name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#F4EEF1]">{CLIENT_KIND_LABEL[client.client_kind]}</span>
              {client.followed_first_name ? (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#A79AA3]">Suivi : {client.followed_first_name}</span>
              ) : null}
              {client.archived_at ? (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#A79AA3]">● Archivé</span>
              ) : (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#8FD3B0]">● Actif</span>
              )}
              {genderLabel(client.gender) ? (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#A79AA3]">{genderLabel(client.gender)}</span>
              ) : null}
              {ageFromBirthDate(client.birth_date) != null ? (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#A79AA3]">
                  {ageFromBirthDate(client.birth_date)} ans
                  {client.birth_date ? ` · ${new Date(`${client.birth_date}T12:00:00`).toLocaleDateString("fr-FR")}` : ""}
                </span>
              ) : null}
              {(client.no_show_count ?? 0) > 0 ? (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#E7A0A8]">
                  {client.no_show_count} absence{(client.no_show_count ?? 0) > 1 ? "s" : ""}
                </span>
              ) : null}
              {client.waitlisted ? (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#A79AA3]">Liste d’attente</span>
              ) : null}
              {client.blacklisted_at ? (
                <span className="rounded-full bg-[#1B171D] px-3 py-1 text-[#E7A0A8]">Blacklisté</span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`${praticienPaths.agenda}?client=${client.id}`} className={`${primary} max-[1199px]:hidden`}>
            + Rendez-vous
          </Link>
          <button type="button" className={`${secondary} max-[1199px]:hidden`} onClick={() => setTestOpen(true)}>
            Envoyer un test
          </button>
          <Link href={`${praticienPaths.facturation}?client=${client.id}`} className={`${secondary} max-[1199px]:hidden`}>
            Créer une facture
          </Link>
          <div className="relative">
            <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full border border-[#2E2830] bg-[#1B171D]" aria-label="Plus d’actions" onClick={() => setMenuOpen((open) => !open)}>
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen ? (
              <div className="absolute right-0 z-20 mt-2 w-64 rounded-[18px] border border-[#2E2830] bg-[#151217] p-2 text-sm">
                <Link href={`${praticienPaths.agenda}?client=${client.id}`} className="block rounded-xl px-3 py-2 hover:bg-white/[0.04] min-[1200px]:hidden">+ Rendez-vous</Link>
                <button type="button" className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/[0.04] min-[1200px]:hidden" onClick={() => { setMenuOpen(false); setTestOpen(true); }}>Envoyer un test</button>
                <Link href={`${praticienPaths.facturation}?client=${client.id}`} className="block rounded-xl px-3 py-2 hover:bg-white/[0.04] min-[1200px]:hidden">Créer une facture</Link>
                <button type="button" className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/[0.04]" onClick={() => { setMenuOpen(false); setEditOpen(true); }}>Modifier la fiche</button>
                <button
                  type="button"
                  className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/[0.04]"
                  onClick={() => {
                    setMenuOpen(false);
                    void patch({ archived: !client.archived_at }).then(() => toast.success(client.archived_at ? "Fiche réactivée" : "Fiche archivée"));
                  }}
                >
                  {client.archived_at ? "Désarchiver" : "Archiver"}
                </button>
                <a href={`/api/expert/care/clients/${client.id}/export`} className="block rounded-xl px-3 py-2 hover:bg-white/[0.04]" onClick={() => setMenuOpen(false)}>
                  Exporter les données du client
                </a>
                <button
                  type="button"
                  className="block w-full rounded-xl px-3 py-2 text-left text-[#E7A0A8] hover:bg-white/[0.04]"
                  onClick={() => {
                    setMenuOpen(false);
                    if (!window.confirm("Supprimer définitivement cette fiche ? Les tests et factures liés seront retirés.")) return;
                    void fetch(`/api/expert/care/clients/${client.id}`, { method: "DELETE" }).then((res) => {
                      if (!res.ok) return toast.error("Suppression impossible");
                      router.push(praticienPaths.dossiers);
                    });
                  }}
                >
                  Supprimer
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <nav className="relative mt-8 inline-flex max-w-full flex-wrap rounded-full bg-[#151217] p-1" aria-label="Sections de la fiche">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === item.id ? "bg-[#F4EEF1] text-[#2A1D24]" : "text-[#A79AA3]"}`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="relative mt-6">
        {tab === "apercu" ? (
          <Overview
            data={data}
            notes={notes}
            saved={saved}
            busy={busy}
            onNotes={saveNotes}
            onPlan={`${praticienPaths.agenda}?client=${client.id}`}
            onSendTest={() => setTestOpen(true)}
            onInvite={() => {
              void fetch(`/api/expert/care/clients/${client.id}/invite`, { method: "POST" })
                .then(async (res) => {
                  const json = await res.json();
                  if (!res.ok) throw new Error(json.error ?? "Invitation impossible");
                  toast.success(json.emailed ? "Invitation envoyée" : "Invitation enregistrée");
                  await load();
                })
                .catch((err: unknown) => toast.error(err instanceof Error ? err.message : "Invitation impossible"));
            }}
            onSynthesis={() => void makeSynthesis()}
            onOpenTest={(id) => {
              setOpenTestId(id);
              setTab("tests");
            }}
            copy={copy}
            address={address}
            phone={phone}
          />
        ) : null}
        {tab === "seances" ? <SessionsPanel sessions={data.sessions} planHref={`${praticienPaths.agenda}?client=${client.id}`} /> : null}
        {tab === "tests" ? (
          <TestsPanel
            responses={data.responses}
            invites={data.invites}
            openId={openTestId}
            onOpen={setOpenTestId}
            onSend={() => setTestOpen(true)}
            onSynthesis={() => void makeSynthesis()}
            busy={busy}
          />
        ) : null}
        {tab === "documents" ? <DocumentsPanel invoices={data.invoices} href={`${praticienPaths.facturation}?client=${client.id}`} /> : null}
      </div>

      {testOpen ? (
        <Modal title="Envoyer un test" onClose={() => setTestOpen(false)}>
          <div className="space-y-2">
            {BYOUND_CARE_TESTS.map((item) => (
              <button
                key={item.slug}
                type="button"
                disabled={busy}
                onClick={() => void sendTest(item.slug)}
                className="flex w-full items-start justify-between rounded-[18px] border border-[#2E2830] bg-[#1B171D] px-4 py-3 text-left"
              >
                <span>
                  <span className="block text-sm font-extrabold">{item.title}</span>
                  <span className="mt-1 block text-xs text-[#A79AA3]">{item.description}</span>
                </span>
                <span className="text-xs text-[#A79AA3]">{item.minutes} min</span>
              </button>
            ))}
          </div>
        </Modal>
      ) : null}
      {editOpen ? <EditModal client={client} onClose={() => setEditOpen(false)} onSave={async (body) => { await patch(body); setEditOpen(false); toast.success("Fiche mise à jour"); }} /> : null}
      {rdvOpen && rdvParam ? (
        <RdvModal
          client={client}
          session={
            data.sessions.find((item) => sessionMatchesRdv(item.id, rdvParam) || sessionMatchesRdv(item.sourceId, rdvParam)) ??
            (rdvAt
              ? {
                  id: rdvParam,
                  sourceId: rdvParam,
                  startsAt: rdvAt,
                  endsAt: rdvAt,
                  durationMin: 50,
                  format: "cabinet" as const,
                  location: "",
                  prestation: null,
                  reason: null,
                  visioUrl: null,
                  status: "planifiee" as const,
                  report: "",
                  noShow: false,
                }
              : null)
          }
          onClose={() => {
            setRdvOpen(false);
            const params = new URLSearchParams(search.toString());
            params.delete("rdv");
            params.delete("at");
            const query = params.toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
          }}
          onSaved={async (payload) => {
            setData(payload);
            setSuccess("Rendez-vous enregistré");
          }}
        />
      ) : null}
    </div>
  );
}

function Overview({
  data,
  notes,
  saved,
  busy,
  onNotes,
  onPlan,
  onSendTest,
  onInvite,
  onSynthesis,
  onOpenTest,
  copy,
  address,
  phone,
}: {
  data: Payload;
  notes: string;
  saved: "idle" | "saving" | "saved";
  busy: boolean;
  onNotes: (value: string) => void;
  onPlan: string;
  onSendTest: () => void;
  onInvite: () => void;
  onSynthesis: () => void;
  onOpenTest: (id: string) => void;
  copy: (value: string) => void;
  address: string;
  phone: string;
}) {
  const client = data.client;
  const upcoming = data.upcoming;
  const tiles = [
    data.stats.sessionsDone > 0 ? { k: `${data.stats.sessionsDone}`, l: "séances réalisées" } : null,
    data.stats.testsDone > 0 ? { k: `${data.stats.testsDone}`, l: "tests complétés" } : null,
    data.stats.toInvoiceCents > 0
      ? { k: `${Math.round(data.stats.toInvoiceCents / 100)} €`, l: "à facturer" }
      : null,
    {
      k: client.created_at ? new Date(client.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) : "—",
      l: "client depuis",
    },
  ].filter(Boolean) as Array<{ k: string; l: string }>;
  const followed = [client.followed_first_name, client.child_one_first_name].filter(Boolean)[0];

  return (
    <div className="grid gap-4 min-[1200px]:grid-cols-[1.6fr_1fr]">
      <div className="space-y-4">
        {upcoming ? <NextSession session={upcoming} /> : (
          <section className={`${card} p-5`}>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#A79AA3]">Prochaine séance</p>
            <p className="mt-2 text-lg font-extrabold">Planifier la prochaine séance</p>
            <Link href={onPlan} className={`${primary} mt-4`}>+ Rendez-vous</Link>
          </section>
        )}
        <div className="grid grid-cols-2 gap-3 min-[720px]:grid-cols-4 min-[1200px]:grid-cols-4 max-[1199px]:grid-cols-2">
          {tiles.map((item) => (
            <div key={item.l} className={`${card} p-4`}>
              <p className="text-2xl font-extrabold">{item.k}</p>
              <p className="mt-1 text-xs text-[#A79AA3]">{item.l}</p>
            </div>
          ))}
        </div>
        <section className={`${card} p-5`}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#A79AA3]">Tests Byound Care</p>
            {data.responses.length ? (
              <button type="button" className="text-xs font-semibold text-[#E9B8C2]" onClick={() => onOpenTest(data.responses[0].id)}>Tout voir →</button>
            ) : null}
          </div>
          {data.responses.length || data.invites.length ? (
            <ul className="mt-4 space-y-3">
              {data.responses.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="block font-extrabold">{careTestTitle(row.test_slug)}</span>
                    <span className="text-xs text-[#A79AA3]">Complété · {dayParts(row.submitted_at).short}</span>
                  </span>
                  <button type="button" className={secondary} onClick={() => onOpenTest(row.id)}>Voir les résultats</button>
                </li>
              ))}
              {data.invites.filter((item) => !item.completed_at).map((item) => (
                <li key={item.id} className="text-sm">
                  <span className="font-extrabold">{careTestTitle(item.test_slug)}</span>
                  <span className="ml-2 text-xs text-[#A79AA3]">Envoyé{item.sent_at ? ` · ${dayParts(item.sent_at).short}` : ""}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-[22px] border border-dashed border-[#E9B8C2]/50 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E9B8C2]/15 text-[#E9B8C2]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-extrabold">Lancer un premier test</p>
                  <p className="mt-1 text-sm text-[#A79AA3]">Le client le reçoit par e-mail. Les résultats apparaîtront ici avec la synthèse.</p>
                  <button type="button" className={`${primary} mt-4`} onClick={onSendTest}>Envoyer un test</button>
                </div>
              </div>
            </div>
          )}
          {data.responses.length ? (
            <button type="button" disabled={busy} onClick={onSynthesis} className={`${primary} mt-4`}>
              {busy ? "Synthèse…" : "Générer la synthèse"}
            </button>
          ) : null}
        </section>
        <section className={`${card} p-5`}>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#A79AA3]">Historique</p>
          <ol className="mt-4 space-y-3">
            {data.history.map((item) => (
              <li key={item.id} className="flex gap-3 text-sm">
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.tone === "green" ? "bg-[#8FD3B0]" : item.tone === "pink" ? "bg-[#E9B8C2]" : "bg-[#6B6170]"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">{item.title}</span>
                  <span className="text-xs text-[#A79AA3]">{item.detail}</span>
                </span>
                <span className="text-xs text-[#A79AA3]">{dayParts(item.at).short}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <div className="space-y-4">
        <section className={`${card} p-5`}>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#A79AA3]">Coordonnées</p>
          <ul className="mt-4 space-y-3 text-sm">
            {client.email ? <Coord icon={<Mail className="h-4 w-4" />} label="E-mail" value={client.email} onCopy={() => copy(client.email)} /> : null}
            {client.email_2 ? <Coord icon={<Mail className="h-4 w-4" />} label="E-mail 2" value={client.email_2} onCopy={() => copy(client.email_2)} /> : null}
            {phone ? <Coord icon={<Phone className="h-4 w-4" />} label="Téléphone" value={phone} onCopy={() => copy(phone)} /> : null}
            {client.phone_2 ? (
              <Coord icon={<Phone className="h-4 w-4" />} label="Téléphone 2" value={formatPhoneFr(client.phone_2)} onCopy={() => copy(formatPhoneFr(client.phone_2))} />
            ) : null}
            {address ? <Coord icon={<MapPin className="h-4 w-4" />} label="Adresse" value={address} onCopy={() => copy(address)} /> : null}
            {followed ? <Coord icon={<Heart className="h-4 w-4" />} label="Personne suivie" value={`${followed} · enfant`} onCopy={() => copy(String(followed))} /> : null}
          </ul>
        </section>
        {client.last_reason || client.provenance || (client.appointments_done ?? 0) > 0 || client.next_appointment_at ? (
          <section className={`${card} p-5`}>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#A79AA3]">Dossier cabinet</p>
            <ul className="mt-4 space-y-2 text-sm">
              {client.last_reason ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Dernier motif</span>
                  <span className="font-semibold">{client.last_reason}</span>
                </li>
              ) : null}
              {client.last_place ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Dernier lieu</span>
                  <span className="font-semibold">{client.last_place}</span>
                </li>
              ) : null}
              {client.last_appointment_at ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Dernier RDV</span>
                  <span className="font-semibold">{dayParts(client.last_appointment_at).short} · {dayParts(client.last_appointment_at).time}</span>
                </li>
              ) : null}
              {client.next_appointment_at ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Prochain RDV</span>
                  <span className="font-semibold">{dayParts(client.next_appointment_at).dayMonth} · {dayParts(client.next_appointment_at).time}</span>
                </li>
              ) : null}
              {(client.appointments_done ?? 0) > 0 || (client.appointments_upcoming ?? 0) > 0 ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Séances</span>
                  <span className="font-semibold">
                    {client.appointments_done ?? 0} passées
                    {(client.appointments_upcoming ?? 0) > 0 ? ` · ${client.appointments_upcoming} à venir` : ""}
                  </span>
                </li>
              ) : null}
              {(client.cancellations_patient ?? 0) > 0 || (client.cancellations_pro ?? 0) > 0 ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Annulations</span>
                  <span className="font-semibold">
                    {client.cancellations_patient ?? 0} patient · {client.cancellations_pro ?? 0} praticien
                  </span>
                </li>
              ) : null}
              {client.provenance ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Provenance</span>
                  <span className="font-semibold">{client.provenance}</span>
                </li>
              ) : null}
              {client.communication ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Communication</span>
                  <span className="font-semibold">{client.communication}</span>
                </li>
              ) : null}
              {client.care_started_at ? (
                <li>
                  <span className="block text-xs text-[#A79AA3]">Prise en charge</span>
                  <span className="font-semibold">{dayParts(client.care_started_at).short}</span>
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}
        <section className={`${card} p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#A79AA3]">Espace patient</p>
            <span className="text-xs text-[#A79AA3]">
              {data.space.status === "connected" ? "Connecté" : data.space.status === "invited" ? `Invitation envoyée le ${dayParts(data.space.invitedAt ?? "").short}` : "Hors ligne"}
            </span>
          </div>
          <p className="mt-3 text-sm text-[#A79AA3]">
            {data.space.status === "connected"
              ? "Le client peut consulter les documents que vous partagez, en toute confidentialité."
              : "Invitez le client pour partager les résultats et les documents en toute confidentialité."}
          </p>
          {data.space.status !== "connected" ? (
            <button type="button" className={`${secondary} mt-4 w-full`} onClick={onInvite}>
              Inviter à créer son espace →
            </button>
          ) : null}
        </section>
        <section className={`${card} p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#A79AA3]">Notes privées</p>
            <span className="text-xs text-[#A79AA3]">{saved === "saving" ? "Enregistrement…" : saved === "saved" ? "Enregistré" : ""}</span>
          </div>
          <textarea
            value={notes}
            onChange={(event) => onNotes(event.target.value)}
            rows={6}
            placeholder="Visible par vous seule. Ajoutez une observation…"
            className="mt-3 w-full resize-none rounded-[18px] border border-[#2E2830] bg-[#1B171D] p-3 text-sm text-[#F4EEF1] outline-none"
          />
          <p className="mt-3 flex items-start gap-2 text-xs text-[#A79AA3]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Jamais partagé, ni avec le client ni avec Byound
          </p>
        </section>
      </div>
    </div>
  );
}

function NextSession({ session }: { session: ClientFicheSession }) {
  const parts = dayParts(session.startsAt);
  const start = new Date(session.startsAt).getTime();
  const end = new Date(session.endsAt).getTime();
  const canJoin = session.format === "visio" && Date.now() >= start - 15 * 60 * 1000 && Date.now() <= end;
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-[26px] bg-gradient-to-r from-[#E9B8C2] to-[#D99AA8] p-5 text-[#2A1D24]">
      <div className="flex h-[4.75rem] w-[4.75rem] flex-col items-center justify-center rounded-[18px] bg-[#2A1D24]/10 text-center">
        <span className="text-[10px] font-extrabold tracking-wider">{parts.dow}</span>
        <span className="text-xl font-extrabold leading-none">{parts.num}</span>
        <span className="text-[10px] font-extrabold tracking-wider">{parts.month}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]">Prochaine séance</p>
        <p className="mt-1 text-lg font-extrabold">{parts.long}</p>
        <p className="text-sm font-extrabold">{parts.time} · {session.durationMin} min · {session.format === "visio" ? "Visio" : "Cabinet"}</p>
        <p className="text-sm opacity-80">{session.prestation || "Séance"}</p>
      </div>
      {session.format === "visio" ? (
        canJoin && session.visioUrl ? (
          <a href={session.visioUrl} className="rounded-full bg-[#2A1D24] px-4 py-2.5 text-sm font-extrabold text-[#E9B8C2]">Rejoindre la visio</a>
        ) : (
          <span className="rounded-full bg-[#2A1D24]/15 px-4 py-2.5 text-sm font-extrabold">Rejoindre la visio</span>
        )
      ) : (
        <button
          type="button"
          className="rounded-full bg-[#2A1D24] px-4 py-2.5 text-sm font-extrabold text-[#E9B8C2]"
          onClick={() => toast.success(session.location || "Cabinet")}
        >
          Voir l’adresse
        </button>
      )}
    </section>
  );
}

function Coord({ icon, label, value, onCopy }: { icon: ReactNode; label: string; value: string; onCopy: () => void }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 text-[#E9B8C2]">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-[#A79AA3]">{label}</span>
        <span className="font-semibold">{value}</span>
      </span>
      <button type="button" className="text-[#A79AA3]" aria-label={`Copier ${label}`} onClick={onCopy}>
        <Copy className="h-4 w-4" />
      </button>
    </li>
  );
}

function SessionsPanel({ sessions, planHref }: { sessions: ClientFicheSession[]; planHref: string }) {
  if (!sessions.length) {
    return (
      <section className={`${card} p-6`}>
        <p className="font-extrabold">Planifier la prochaine séance</p>
        <Link href={planHref} className={`${primary} mt-4`}>+ Rendez-vous</Link>
      </section>
    );
  }
  return (
    <ul className="space-y-3">
      {sessions.map((session) => {
        const parts = dayParts(session.startsAt);
        return (
          <li key={session.id} className={`${card} flex items-center justify-between gap-3 p-4`}>
            <span>
              <span className="block font-extrabold">{parts.short} · {parts.time}</span>
              <span className="text-sm text-[#A79AA3]">{session.durationMin} min · {session.format === "visio" ? "Visio" : "Cabinet"} · {session.reason || session.prestation || "Séance"}{session.noShow ? " · Absent" : ""}{session.status === "annulee" ? " · Annulé" : ""}</span>
            </span>
            <span className="text-xs text-[#A79AA3]">{session.status === "annulee" ? "Annulée" : session.status === "absent" ? "Absent" : session.status === "realisee" ? "Réalisée" : "Planifiée"}</span>
          </li>
        );
      })}
    </ul>
  );
}

function TestsPanel({
  responses,
  invites,
  openId,
  onOpen,
  onSend,
  onSynthesis,
  busy,
}: {
  responses: ResponseRow[];
  invites: Invite[];
  openId: string | null;
  onOpen: (id: string | null) => void;
  onSend: () => void;
  onSynthesis: () => void;
  busy: boolean;
}) {
  if (!responses.length && !invites.length) {
    return (
      <div className="rounded-[22px] border border-dashed border-[#E9B8C2]/50 p-6">
        <p className="font-extrabold">Lancer un premier test</p>
        <p className="mt-1 text-sm text-[#A79AA3]">Le client le reçoit par e-mail. Les résultats apparaîtront ici avec la synthèse.</p>
        <button type="button" className={`${primary} mt-4`} onClick={onSend}>Envoyer un test</button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {responses.length ? (
        <button type="button" disabled={busy} onClick={onSynthesis} className={primary}>
          {busy ? "Synthèse…" : "Générer la synthèse"}
        </button>
      ) : null}
      {responses.map((row) => {
        const summary = summarizeCareTest(row.test_slug, row.answers);
        const open = openId === row.id;
        const aiText = stripAiMarkup(row.synthesis);
        return (
          <article key={row.id} className={`${card} p-5`}>
            <button type="button" className="flex w-full items-start justify-between gap-4 text-left" onClick={() => onOpen(open ? null : row.id)}>
              <span>
                <span className="block text-lg font-extrabold">{careTestTitle(row.test_slug)}</span>
                <span className="mt-1 block text-sm text-[#A79AA3]">{dayParts(row.submitted_at).short} · Complété</span>
                <span className="mt-2 block text-sm">{summary.overallLabel}</span>
              </span>
              <span className="rounded-full bg-[#E9B8C2] px-3 py-1 text-xs font-extrabold text-[#2A1D24]">Voir les résultats</span>
            </button>
            {open ? (
              <div className="mt-5 space-y-4 border-t border-[#2E2830] pt-5 text-sm">
                <p className="whitespace-pre-wrap leading-6 text-[#DADDE4]">{summary.analysis}</p>
                {aiText ? <p className="whitespace-pre-wrap leading-6 text-[#DADDE4]">{aiText}</p> : null}
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

function DocumentsPanel({ invoices, href }: { invoices: Invoice[]; href: string }) {
  return (
    <div className="space-y-3">
      <Link href={href} className={primary}>Créer une facture</Link>
      {invoices.map((item) => (
        <article key={item.id} className={`${card} flex items-center justify-between p-4 text-sm`}>
          <span>
            <span className="block font-extrabold">{item.designation}</span>
            <span className="text-xs text-[#A79AA3]">{dayParts(item.sent_at ?? item.created_at).short}</span>
          </span>
          <span className="font-extrabold">{(item.amount_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</span>
        </article>
      ))}
      {!invoices.length ? <p className="text-sm text-[#A79AA3]">Les factures envoyées apparaîtront ici.</p> : null}
    </div>
  );
}

function RdvModal({
  client,
  session,
  onClose,
  onSaved,
}: {
  client: Client;
  session: ClientFicheSession | null;
  onClose: () => void;
  onSaved: (payload: Payload) => Promise<void>;
}) {
  const [report, setReport] = useState(session?.report ?? "");
  const [createInvoice, setCreateInvoice] = useState(true);
  const [paid, setPaid] = useState(true);
  const [busy, setBusy] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setReport(session?.report ?? "");
  }, [session?.sourceId, session?.report]);
  const start = session ? new Date(session.startsAt) : null;
  const dateLabel = start
    ? new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(start)
    : "Date à confirmer";
  const timeLabel = start
    ? new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(start)
    : "";
  const person = [client.last_name.toLocaleUpperCase("fr-FR"), client.first_name].filter(Boolean).join(" ") || client.email;

  const persist = async (body: Record<string, unknown>) => {
    if (!session) return;
    const res = await fetch(`/api/expert/care/clients/${client.id}/rdv`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId: session.sourceId, startsAt: session.startsAt, ...body }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Enregistrement impossible");
    await onSaved(json as Payload);
  };

  const saveReport = (value: string) => {
    setReport(value);
    if (!session) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persist({ report: value }).catch((err: unknown) => {
        toast.error(err instanceof Error ? err.message : "Compte rendu impossible à enregistrer");
      });
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={onClose}>
      <div className={`${card} w-full max-w-lg p-6`} onClick={(event) => event.stopPropagation()} role="dialog" aria-labelledby="rdv-fiche-title">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A79AA3]">Rendez-vous</p>
        <h2 id="rdv-fiche-title" className="mt-2 text-2xl font-extrabold tracking-tight text-[#F4EEF1]">
          {person}
        </h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div>
            <dt className="text-[#A79AA3]">Date</dt>
            <dd className="font-extrabold capitalize">{dateLabel}</dd>
          </div>
          <div>
            <dt className="text-[#A79AA3]">Heure</dt>
            <dd className="font-extrabold">{timeLabel || "—"}</dd>
          </div>
          {session?.reason || session?.prestation ? (
            <div>
              <dt className="text-[#A79AA3]">Motif</dt>
              <dd className="font-extrabold">{session.reason || session.prestation}</dd>
            </div>
          ) : null}
        </dl>
        <label className="mt-5 block text-sm font-extrabold" htmlFor="rdv-report">
          Compte rendu du rendez-vous
        </label>
        <textarea
          id="rdv-report"
          value={report}
          onChange={(event) => saveReport(event.target.value)}
          rows={7}
          placeholder="Notes de séance, observations, suite à donner…"
          className="mt-2 w-full resize-none rounded-[18px] border border-[#2E2830] bg-[#1B171D] p-3 text-sm text-[#F4EEF1] outline-none"
        />
        <div className="mt-4 space-y-2 rounded-[18px] border border-[#2E2830] bg-[#1B171D] px-4 py-3">
          <label className="flex items-center gap-3 text-sm font-extrabold">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#E9B8C2]"
              checked={createInvoice}
              onChange={(event) => {
                const next = event.target.checked;
                setCreateInvoice(next);
                if (next) setPaid(true);
              }}
            />
            Créer une facture
          </label>
          <label className={`flex items-center gap-3 text-sm font-extrabold ${createInvoice ? "" : "opacity-40"}`}>
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#E9B8C2]"
              checked={createInvoice && paid}
              disabled={!createInvoice}
              onChange={(event) => setPaid(event.target.checked)}
            />
            Paiement effectué
          </label>
          <p className="text-xs text-[#A79AA3]">
            Une facture payée est comptée dans le chiffre d’affaires du tableau de bord.
          </p>
        </div>
        <div className="mt-5 grid gap-2">
          <button
            type="button"
            disabled={busy}
            className={primary}
            onClick={() => {
              if (!session) return;
              setBusy(true);
              void (async () => {
                await persist({ report });
                if (createInvoice && !session.noShow) {
                  const catalog = await fetch("/api/expert/care/invoices", { cache: "no-store" }).then((res) => res.json());
                  const prestations = Array.isArray(catalog.prestations) ? catalog.prestations : [];
                  const match = prestations.find(
                    (item: { label?: string; cents?: number | null }) =>
                      session.prestation && String(item.label ?? "").toLocaleLowerCase("fr-FR") === session.prestation.toLocaleLowerCase("fr-FR") && item.cents,
                  );
                  const cents = Number(match?.cents ?? catalog.sessionPriceCents) || 0;
                  if (!cents) throw new Error("Indiquez un tarif dans Prestations pour facturer cette séance.");
                  const invoiceRes = await fetch("/api/expert/care/invoices", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      clientId: client.id,
                      sourceId: session.sourceId,
                      paid,
                      skipEmail: true,
                      designation: session.prestation || session.reason || "Séance d'accompagnement",
                      lines: [{ label: session.prestation || session.reason || "Séance d'accompagnement", cents }],
                      address_line: client.address_line ?? "",
                      postal_code: client.postal_code ?? "",
                      city: client.city ?? "",
                    }),
                  });
                  const invoiceJson = await invoiceRes.json();
                  if (!invoiceRes.ok) throw new Error(invoiceJson.error ?? "Facture impossible à créer");
                  toast.success(invoiceJson.already ? "Facture déjà enregistrée" : paid ? "Compte rendu et facture payée enregistrés" : "Compte rendu et facture enregistrés");
                } else {
                  toast.success("Compte rendu enregistré");
                }
                onClose();
              })()
                .catch((err: unknown) => toast.error(err instanceof Error ? err.message : "Enregistrement impossible"))
                .finally(() => setBusy(false));
            }}
          >
            {busy ? "Enregistrement…" : "Enregistrer"}
          </button>
          <Link href={`${praticienPaths.agenda}?client=${client.id}`} className={secondary}>
            Positionner un nouveau rendez-vous
          </Link>
          <button
            type="button"
            disabled={busy || session?.noShow}
            className={`${secondary} disabled:opacity-40`}
            onClick={() => {
              if (!session) return;
              setBusy(true);
              void persist({ noShow: true, report })
                .then(() => {
                  toast.success("Absence enregistrée");
                  onClose();
                })
                .catch((err: unknown) => toast.error(err instanceof Error ? err.message : "Absence impossible à enregistrer"))
                .finally(() => setBusy(false));
            }}
          >
            {session?.noShow ? "Absence déjà comptabilisée" : "Client absent"}
          </button>
          <button type="button" className="h-11 text-sm font-extrabold text-[#A79AA3]" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={onClose}>
      <div className={`${card} w-full max-w-md p-5`} onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-lg font-extrabold">{title}</p>
          <button type="button" className={secondary} onClick={onClose}>Fermer</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EditModal({
  client,
  onClose,
  onSave,
}: {
  client: Client;
  onClose: () => void;
  onSave: (body: Record<string, string>) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  return (
    <Modal title="Modifier la fiche" onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          setPending(true);
          void onSave({
            first_name: String(form.get("first_name") ?? ""),
            last_name: String(form.get("last_name") ?? ""),
            email: String(form.get("email") ?? ""),
            phone: String(form.get("phone") ?? ""),
            address_line: String(form.get("address_line") ?? ""),
            postal_code: String(form.get("postal_code") ?? ""),
            city: String(form.get("city") ?? ""),
          }).finally(() => setPending(false));
        }}
      >
        <input name="first_name" defaultValue={client.first_name} className="h-11 rounded-2xl border border-[#2E2830] bg-[#1B171D] px-3" placeholder="Prénom" />
        <input name="last_name" defaultValue={client.last_name} className="h-11 rounded-2xl border border-[#2E2830] bg-[#1B171D] px-3" placeholder="Nom" />
        <input name="email" defaultValue={client.email} className="h-11 rounded-2xl border border-[#2E2830] bg-[#1B171D] px-3" placeholder="E-mail" />
        <input name="phone" defaultValue={client.phone ?? ""} className="h-11 rounded-2xl border border-[#2E2830] bg-[#1B171D] px-3" placeholder="Téléphone" />
        <input name="address_line" defaultValue={client.address_line ?? ""} className="h-11 rounded-2xl border border-[#2E2830] bg-[#1B171D] px-3" placeholder="Adresse" />
        <div className="grid grid-cols-2 gap-2">
          <input name="postal_code" defaultValue={client.postal_code ?? ""} className="h-11 rounded-2xl border border-[#2E2830] bg-[#1B171D] px-3" placeholder="Code postal" />
          <input name="city" defaultValue={client.city ?? ""} className="h-11 rounded-2xl border border-[#2E2830] bg-[#1B171D] px-3" placeholder="Ville" />
        </div>
        <button type="submit" disabled={pending} className={primary}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </form>
    </Modal>
  );
}
