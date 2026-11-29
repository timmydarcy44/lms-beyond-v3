"use client";

import { useEffect, useMemo, useState } from "react";

import { formatRegisterDateTime, type CfaRegisterEntry } from "@/lib/cfa/person-register";

const FOLLOW_CHANNELS = [
  { value: "call", label: "Appel téléphonique" },
  { value: "meeting", label: "Entretien en face à face" },
  { value: "visio", label: "Visio" },
  { value: "email_sent", label: "E-mail" },
  { value: "note", label: "Note" },
] as const;

const FOLLOW_FILTER = new Set(["call", "meeting", "email_sent", "note", "follow_up"]);

function toLocalInput(iso?: string | Date) {
  const date = iso instanceof Date ? iso : iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function CfaPersonRegister({
  personId,
  allowLog = false,
  followUpOnly = false,
  collapsible = false,
  title = "Registre",
  subtitle = "Chaque échange et chaque modification, avec date, heure et responsable.",
}: {
  personId: string;
  allowLog?: boolean;
  followUpOnly?: boolean;
  collapsible?: boolean;
  title?: string;
  subtitle?: string;
}) {
  const [entries, setEntries] = useState<CfaRegisterEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [channel, setChannel] = useState<(typeof FOLLOW_CHANNELS)[number]["value"]>("call");
  const [detail, setDetail] = useState("");
  const [occurredAt, setOccurredAt] = useState(() => toLocalInput());
  const [occurredAtEdited, setOccurredAtEdited] = useState(false);
  const [pdf, setPdf] = useState<File | null>(null);
  const [openEntry, setOpenEntry] = useState<CfaRegisterEntry | null>(null);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetch(`/api/super-admin/crm/cfa/register?id=${encodeURIComponent(personId)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        setEntries(Array.isArray(json.entries) ? json.entries : []);
      })
      .catch(() => {
        if (!cancelled) setEntries([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [personId]);

  useEffect(() => {
    if (occurredAtEdited) return;
    const tick = () => setOccurredAt(toLocalInput());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [occurredAtEdited]);

  const visible = useMemo(
    () => (followUpOnly ? entries.filter((entry) => FOLLOW_FILTER.has(entry.type) || entry.title === "Visio") : entries),
    [entries, followUpOnly],
  );

  async function saveExchange() {
    const text = detail.trim();
    if (!text && !pdf) {
      setError("Précisez le contenu de l’échange ou joignez un PDF.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("personId", personId);
      body.set("type", channel);
      body.set("detail", text);
      if (occurredAtEdited && occurredAt) {
        body.set("occurredAt", new Date(occurredAt).toISOString());
      }
      if (pdf) body.set("file", pdf);
      const response = await fetch("/api/super-admin/crm/cfa/register", { method: "POST", body });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || "Enregistrement impossible.");
        return;
      }
      setEntries(Array.isArray(json.entries) ? json.entries : []);
      setDetail("");
      setPdf(null);
      setOccurredAtEdited(false);
      setOccurredAt(toLocalInput());
    } catch {
      setError("Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-[24px] border border-[#1A2340] bg-[#111831] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold tracking-wide text-[#F2F4FA]">{title}</h3>
          <p className="mt-1 text-xs text-[#6C7593]">{subtitle}</p>
        </div>
        {collapsible ? (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
            className="rounded-full border border-[#26304F] px-3 py-1 text-xs font-semibold"
          >
            {expanded ? "Replier" : "Déplier"}
          </button>
        ) : null}
      </div>
      {collapsible && !expanded ? null : (
        <>
          {allowLog ? (
            <div className="mt-4 space-y-3 rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-[#AEB6CC]">
                  Type d’échange
                  <select
                    aria-label="Type d’échange"
                    value={channel}
                    onChange={(event) => setChannel(event.target.value as (typeof FOLLOW_CHANNELS)[number]["value"])}
                    className="mt-1 h-11 w-full rounded-2xl border border-[#26304F] bg-[#111831] px-3 text-sm text-[#EEF1F8]"
                  >
                    {FOLLOW_CHANNELS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-[#AEB6CC]">
                  Date et heure
                  <input
                    aria-label="Date et heure de l’échange"
                    type="datetime-local"
                    value={occurredAt}
                    onChange={(event) => {
                      setOccurredAtEdited(true);
                      setOccurredAt(event.target.value);
                    }}
                    className="mt-1 h-11 w-full rounded-2xl border border-[#26304F] bg-[#111831] px-3 text-sm text-[#EEF1F8]"
                    style={{ colorScheme: "dark" }}
                  />
                </label>
              </div>
              <label className="block text-xs text-[#AEB6CC]">
                Compte rendu
                <textarea
                  aria-label="Compte rendu de l’échange"
                  value={detail}
                  onChange={(event) => setDetail(event.target.value)}
                  rows={4}
                  placeholder="Ce qui a été dit, décidé, à relancer…"
                  className="mt-1 w-full rounded-2xl border border-[#26304F] bg-[#111831] p-3 text-sm text-[#EEF1F8]"
                />
              </label>
              <label className="block text-xs text-[#AEB6CC]">
                PDF (optionnel)
                <input
                  aria-label="Joindre un PDF"
                  type="file"
                  accept="application/pdf"
                  className="mt-1 block w-full text-sm text-[#AEB6CC] file:mr-3 file:rounded-full file:border-0 file:bg-[#6E5BFF] file:px-4 file:py-2 file:text-xs file:font-extrabold file:text-white"
                  onChange={(event) => setPdf(event.target.files?.[0] ?? null)}
                />
                {pdf ? <span className="mt-1 block text-xs text-[#6BE3C0]">{pdf.name}</span> : null}
              </label>
              {error ? <p className="text-sm text-[#F29BCB]">{error}</p> : null}
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveExchange()}
                className="h-11 w-full rounded-full bg-[#6E5BFF] text-sm font-extrabold text-white disabled:opacity-50"
              >
                {busy ? "Enregistrement…" : "Enregistrer l’échange"}
              </button>
            </div>
          ) : null}
          {loading ? <p className="mt-4 text-sm text-[#9AA3BD]">Chargement du registre…</p> : null}
          {!loading && visible.length === 0 ? (
            <p className="mt-4 text-sm text-[#9AA3BD]">
              {followUpOnly ? "Aucun échange enregistré pour l’instant." : "Aucun événement enregistré pour l’instant."}
            </p>
          ) : null}
          <ol className="mt-4 space-y-3">
            {visible.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => setOpenEntry(entry)}
                  className="w-full rounded-2xl border border-[#1A2340] bg-[#0B1122] px-4 py-3 text-left hover:border-[#6E5BFF]"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8DB8FF]">
                    {formatRegisterDateTime(entry.occurredAt)}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#F2F4FA]">{entry.title}</p>
                  {entry.detail ? (
                    <p className="mt-0.5 line-clamp-2 text-sm text-[#C9D2E8]">{entry.detail}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-[#9AA3BD]">
                    {entry.actorName}
                    {entry.actorEmail ? ` · ${entry.actorEmail}` : ""}
                    {entry.proofName || entry.proofUrl ? " · PDF" : ""}
                    {" · Lire"}
                  </p>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
      {openEntry ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpenEntry(null)}>
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[26px] bg-[#111831] p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8DB8FF]">
              {formatRegisterDateTime(openEntry.occurredAt)}
            </p>
            <h4 className="mt-2 text-xl font-extrabold">{openEntry.title}</h4>
            <p className="mt-1 text-sm text-[#9AA3BD]">
              {openEntry.actorName}
              {openEntry.actorEmail ? ` · ${openEntry.actorEmail}` : ""}
            </p>
            {openEntry.detail ? (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#C9D2E8]">{openEntry.detail}</p>
            ) : (
              <p className="mt-4 text-sm text-[#6C7593]">Aucun texte saisi.</p>
            )}
            {openEntry.proofUrl ? (
              <a
                href={openEntry.proofUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex h-11 items-center rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white"
              >
                Ouvrir le PDF{openEntry.proofName ? ` · ${openEntry.proofName}` : ""}
              </a>
            ) : null}
            <button type="button" className="mt-4 block text-sm font-semibold text-[#AEB6CC]" onClick={() => setOpenEntry(null)}>
              Fermer
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
