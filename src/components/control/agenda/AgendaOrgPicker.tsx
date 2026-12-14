"use client";

import { useEffect, useState } from "react";

const PARTY_LABELS: Record<string, string> = {
  compte: "Compte client",
  pipeline: "Pipeline",
  prescripteur: "Prescripteur",
  apprenant: "Apprenant",
  accueil: "Entreprise d’accueil",
};

const field =
  "w-full rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8] outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]";

export type AgendaOrgValue = {
  organizationId: string;
  organizationName: string;
  contactName: string;
  contactEmail: string;
  pipelineDealId: string;
};

type OrgHit = {
  key: string;
  organizationId: string | null;
  organizationName: string;
  source: string;
  dealId?: string | null;
  contactName?: string;
  contactEmail?: string;
  contactRole?: string;
};
type PersonHit = { key: string; contactName: string; email: string };

export function AgendaOrgPicker({
  value,
  onChange,
  invite,
}: {
  value: AgendaOrgValue;
  onChange: (next: AgendaOrgValue) => void;
  invite?: {
    enabled: boolean;
    message: string;
    onEnabled: (value: boolean) => void;
    onMessage: (value: string) => void;
  };
}) {
  const [query, setQuery] = useState("");
  const [orgHits, setOrgHits] = useState<OrgHit[]>([]);
  const [people, setPeople] = useState<PersonHit[]>([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setOrgHits([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetch(`/api/super/agenda/contacts?q=${encodeURIComponent(q)}`)
        .then((response) => (response.ok ? response.json() : { items: [] }))
        .then((json: { items?: OrgHit[] }) => setOrgHits(json.items ?? []));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!value.organizationId && value.organizationName.trim().length < 2) {
      setPeople([]);
      return;
    }
    const params = new URLSearchParams();
    if (value.organizationId) params.set("orgId", value.organizationId);
    else params.set("company", value.organizationName);
    void fetch(`/api/super/agenda/contacts?${params.toString()}`)
      .then((response) => (response.ok ? response.json() : { items: [] }))
      .then((json: { items?: PersonHit[] }) => setPeople(json.items ?? []));
  }, [value.organizationId, value.organizationName]);

  const selected = Boolean(value.organizationName.trim());
  const noneSelected = !value.contactName && !value.contactEmail && !adding;

  return (
    <div className="space-y-3">
      <label className="block text-sm text-[#8F98B8]">
        Organisation
        <input
          className={`${field} mt-1`}
          placeholder="Entreprise, contact, prescripteur, apprenant…"
          value={query || value.organizationName}
          onChange={(change) => {
            setQuery(change.target.value);
            onChange({
              organizationId: "",
              organizationName: "",
              contactName: "",
              contactEmail: "",
              pipelineDealId: "",
            });
            setAdding(false);
          }}
        />
      </label>
      {orgHits.length ? (
        <ul className="max-h-40 overflow-auto rounded-xl border border-[#1E2747] bg-[#0D1328]">
          {orgHits.map((hit) => (
            <li key={hit.key}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm text-[#EEF0F8]"
                onClick={() => {
                  onChange({
                    organizationId: hit.organizationId ?? "",
                    organizationName: hit.organizationName,
                    contactName: hit.contactName ?? "",
                    contactEmail: hit.contactEmail ?? "",
                    pipelineDealId: hit.dealId ?? "",
                  });
                  setQuery("");
                  setOrgHits([]);
                  setAdding(false);
                }}
              >
                <span className="font-semibold">{hit.contactName || hit.organizationName}</span>
                <span className="ml-2 text-[12px] text-[#8F98B8]">
                  {PARTY_LABELS[hit.source] || hit.source}
                  {hit.contactName ? ` · ${hit.organizationName}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {selected ? (
        <div>
          <p className="text-sm text-[#8F98B8]">Contact (facultatif)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                onChange({ ...value, contactName: "", contactEmail: "" });
              }}
              className="rounded-full border px-3 py-1 text-sm"
              style={{ borderColor: noneSelected ? "#8B7BFF" : "#1E2747", color: "#EEF0F8" }}
            >
              Personne
            </button>
            {people.map((person) => {
              const on =
                !adding &&
                ((person.email && person.email === value.contactEmail) ||
                  (!person.email && person.contactName === value.contactName));
              return (
                <button
                  key={person.key}
                  type="button"
                  onClick={() => {
                    setAdding(false);
                    onChange({ ...value, contactName: person.contactName, contactEmail: person.email });
                  }}
                  className="rounded-full border px-3 py-1 text-sm text-[#EEF0F8]"
                  style={{ borderColor: on ? "#8B7BFF" : "#1E2747" }}
                >
                  {person.contactName || person.email}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setAdding(true);
                onChange({ ...value, contactName: "", contactEmail: "" });
              }}
              className="rounded-full border px-3 py-1 text-sm text-[#EEF0F8]"
              style={{ borderColor: adding ? "#8B7BFF" : "#1E2747" }}
            >
              + Autre
            </button>
          </div>
          {adding ? (
            <div className="mt-2 space-y-2">
              <input
                className={field}
                placeholder="Nom"
                value={value.contactName}
                onChange={(change) => onChange({ ...value, contactName: change.target.value })}
              />
              <input
                className={field}
                type="email"
                placeholder="E-mail (si invitation)"
                value={value.contactEmail}
                onChange={(change) => onChange({ ...value, contactEmail: change.target.value })}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {invite && selected && value.contactEmail.trim() ? (
        <>
          <label className="flex items-start gap-2 text-sm text-[#EEF0F8]">
            <input
              type="checkbox"
              className="mt-1"
              checked={invite.enabled}
              onChange={(change) => invite.onEnabled(change.target.checked)}
            />
            Envoyer un mail pour prévenir
          </label>
          {invite.enabled ? (
            <textarea
              className={field}
              placeholder="Petit mot (optionnel)"
              value={invite.message}
              onChange={(change) => invite.onMessage(change.target.value)}
              rows={3}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
