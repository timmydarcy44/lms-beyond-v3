"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createExpertSlot } from "@/app/dashboard/expert/space-actions";
import { CARE_FOLLOW_UPS, parseFollowUp, validateCareClient, type CareFollowUp } from "@/lib/expert/care-client-fields";
import { CARE_CLIENT_CSV_TEMPLATE } from "@/lib/expert/care-client-csv";
import { BYOUND_CARE_TESTS } from "@/lib/expert/care-tests";
import { centsToInput } from "@/lib/entreprise/offer-conditions";
import type { CarePrestation } from "@/lib/expert/care-prestations";
import type { HomeClient } from "@/lib/praticien/load-praticien-home";
import type { SlotFormat } from "@/lib/expert/space-model";

const field =
  "mt-1 h-12 w-full rounded-2xl border border-[#2E2830] bg-[#1B171D] px-4 text-sm text-[#F4EEF1] outline-none focus:border-[#E9B8C2]";
const selectField =
  "mt-1 h-12 w-full rounded-2xl border border-[#2E2830] bg-[#1B171D] px-4 text-sm font-semibold text-[#F4EEF1] outline-none";

function Shell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-[#2E2830] bg-[#141116] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xl font-extrabold text-[#F4EEF1]">{title}</p>
            {subtitle ? <p className="mt-1 text-sm text-[#A79AA3]">{subtitle}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-[#1B171D] px-3 py-1 text-sm font-extrabold text-[#F4EEF1]">
            Fermer
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

function clientLabel(client: HomeClient) {
  return [client.first_name, client.last_name].filter(Boolean).join(" ").trim() || client.email;
}

export function BookingModal({
  clients,
  format,
  sessionDurationMin,
  onClose,
  onSaved,
}: {
  clients: HomeClient[];
  format: SlotFormat;
  sessionDurationMin: number;
  onClose: () => void;
  onSaved: (title: string, subtitle?: string) => void;
}) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [start, setStart] = useState("09:00");
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [place, setPlace] = useState<"visio" | "presentiel">(format === "presentiel" ? "presentiel" : "visio");
  const [busy, setBusy] = useState(false);
  const endFromStart = () => {
    const [h, m] = start.split(":").map(Number);
    const total = h * 60 + m + sessionDurationMin;
    return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  };

  return (
    <Shell title="Nouveau rendez-vous" subtitle="Le créneau est réservé pour ce client, visible uniquement par vous." onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Client
          <select className={selectField} value={clientId} onChange={(event) => setClientId(event.target.value)}>
            <option value="">Choisir un client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {clientLabel(client)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Format
          <select className={selectField} value={place} onChange={(event) => setPlace(event.target.value as "visio" | "presentiel")}>
            <option value="visio">Visio</option>
            <option value="presentiel">Cabinet</option>
          </select>
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Date
          <input className={field} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Heure
          <input className={field} type="time" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
      </div>
      <button
        type="button"
        disabled={busy}
        className="mt-5 h-12 rounded-full bg-[#E9B8C2] px-6 text-sm font-extrabold text-[#2A1D24] disabled:opacity-60"
        onClick={async () => {
          if (!clientId) {
            toast.error("Choisissez un client.");
            return;
          }
          setBusy(true);
          try {
            const result = await createExpertSlot({
              date,
              start,
              end: endFromStart(),
              format: place,
              kind: "rendez_vous",
              clientId,
            });
            if (!result.ok) throw new Error(result.error ?? "Enregistrement impossible");
            onSaved("Rendez-vous enregistré", result.emailed ? "Le client a reçu la confirmation." : result.emailError);
            router.refresh();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Enregistrement impossible");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Enregistrement…" : "Enregistrer"}
      </button>
    </Shell>
  );
}

export function ClientModal({ onClose, onSaved }: { onClose: () => void; onSaved: (title: string, subtitle?: string) => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [followUp, setFollowUp] = useState<CareFollowUp>("self");
  const [childOneFirst, setChildOneFirst] = useState("");
  const [childOneLast, setChildOneLast] = useState("");
  const [childTwoFirst, setChildTwoFirst] = useState("");
  const [childTwoLast, setChildTwoLast] = useState("");

  return (
    <Shell title="Ajouter un client" subtitle="Identité, adresse et téléphone, pour vos factures et rendez-vous." onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Prénom
          <input className={field} value={first} onChange={(event) => setFirst(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Nom
          <input className={field} value={last} onChange={(event) => setLast(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Adresse e-mail
          <input className={field} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Téléphone
          <input className={field} value={phone} onChange={(event) => setPhone(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3] sm:col-span-2">
          Adresse
          <input className={field} value={addressLine} onChange={(event) => setAddressLine(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Code postal
          <input className={field} value={postalCode} onChange={(event) => setPostalCode(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Ville
          <input className={field} value={city} onChange={(event) => setCity(event.target.value)} />
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3] sm:col-span-2">
          Suivi
          <select className={selectField} value={followUp} onChange={(event) => setFollowUp(parseFollowUp(event.target.value))}>
            {CARE_FOLLOW_UPS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {followUp !== "self" ? (
          <>
            <label className="text-xs font-extrabold text-[#A79AA3]">
              Prénom de l’enfant
              <input className={field} value={childOneFirst} onChange={(event) => setChildOneFirst(event.target.value)} />
            </label>
            <label className="text-xs font-extrabold text-[#A79AA3]">
              Nom de l’enfant
              <input className={field} value={childOneLast} onChange={(event) => setChildOneLast(event.target.value)} />
            </label>
          </>
        ) : null}
        {followUp === "two_children" ? (
          <>
            <label className="text-xs font-extrabold text-[#A79AA3]">
              Prénom du second enfant
              <input className={field} value={childTwoFirst} onChange={(event) => setChildTwoFirst(event.target.value)} />
            </label>
            <label className="text-xs font-extrabold text-[#A79AA3]">
              Nom du second enfant
              <input className={field} value={childTwoLast} onChange={(event) => setChildTwoLast(event.target.value)} />
            </label>
          </>
        ) : null}
      </div>
      <button
        type="button"
        disabled={busy}
        className="mt-5 h-12 rounded-full bg-[#E9B8C2] px-6 text-sm font-extrabold text-[#2A1D24]"
        onClick={async () => {
          const invalid = validateCareClient({
            first_name: first,
            last_name: last,
            email,
            phone,
            address_line: addressLine,
            postal_code: postalCode,
            city,
            follow_up: followUp,
            child_one_first_name: childOneFirst,
            child_one_last_name: childOneLast,
            child_two_first_name: childTwoFirst,
            child_two_last_name: childTwoLast,
          });
          if (invalid) {
            toast.error(invalid);
            return;
          }
          setBusy(true);
          try {
            const res = await fetch("/api/expert/care/clients", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                first_name: first,
                last_name: last,
                email,
                phone,
                address_line: addressLine,
                postal_code: postalCode,
                city,
                follow_up: followUp,
                child_one_first_name: childOneFirst,
                child_one_last_name: childOneLast,
                child_two_first_name: childTwoFirst,
                child_two_last_name: childTwoLast,
              }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error ?? "Création impossible");
            onSaved("Client enregistré", "Le membre est dans Mes clients.");
            router.refresh();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Création impossible");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Enregistrement…" : "Enregistrer"}
      </button>
    </Shell>
  );
}

export function InvoiceModal({
  clients,
  onClose,
  onSaved,
}: {
  clients: HomeClient[];
  onClose: () => void;
  onSaved: (title: string, subtitle?: string) => void;
}) {
  const router = useRouter();
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [prestations, setPrestations] = useState<CarePrestation[]>([]);
  const [addId, setAddId] = useState("");
  const [lines, setLines] = useState<Array<{ key: string; id: string; label: string; price: string }>>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void fetch("/api/expert/care/prestations", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (Array.isArray(json.prestations)) setPrestations(json.prestations);
      })
      .catch(() => undefined);
  }, []);
  const selected = clients.find((item) => item.id === clientId);

  return (
    <Shell title="Créer une facture" subtitle="Elle sera envoyée au client, avec le PDF de votre cabinet." onClose={onClose}>
      <label className="text-xs font-extrabold text-[#A79AA3]">
        Client
        <select className={selectField} value={clientId} onChange={(event) => setClientId(event.target.value)}>
          <option value="">Choisir un client</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {clientLabel(client)}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-4 flex gap-2">
        <select className={selectField} value={addId} onChange={(event) => setAddId(event.target.value)}>
          <option value="">Ajouter une prestation</option>
          {prestations.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
              {item.cents == null ? "" : ` · ${centsToInput(item.cents)} €`}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="h-12 shrink-0 rounded-full bg-[#F4EEF1] px-4 text-sm font-extrabold text-[#2A1D24]"
          onClick={() => {
            const item = prestations.find((row) => row.id === addId);
            if (!item) return;
            setLines((current) => [
              ...current,
              { key: `${item.id}-${Date.now()}`, id: item.id, label: item.label, price: item.cents == null ? "" : centsToInput(item.cents) },
            ]);
            setAddId("");
          }}
        >
          Ajouter
        </button>
      </div>
      <ul className="mt-3 space-y-2">
        {lines.map((line) => (
          <li key={line.key} className="flex gap-2">
            <input className={field} value={line.label} onChange={(event) => setLines((current) => current.map((row) => (row.key === line.key ? { ...row, label: event.target.value } : row)))} />
            <input className={`${field} w-24`} value={line.price} onChange={(event) => setLines((current) => current.map((row) => (row.key === line.key ? { ...row, price: event.target.value } : row)))} />
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={busy}
        className="mt-5 h-12 rounded-full bg-[#E9B8C2] px-6 text-sm font-extrabold text-[#2A1D24]"
        onClick={async () => {
          if (!clientId || !lines.length) {
            toast.error("Choisissez un client et au moins une prestation.");
            return;
          }
          setBusy(true);
          try {
            const res = await fetch("/api/expert/care/invoices", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                clientId,
                lines: lines.map((line) => ({ id: line.id, label: line.label, amount: line.price })),
                address_line: selected?.address_line ?? "",
                postal_code: selected?.postal_code ?? "",
                city: selected?.city ?? "",
              }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
            onSaved(json.emailed ? "Facture envoyée" : "Facture enregistrée", json.emailed ? "Le client a reçu le PDF." : json.emailError);
            router.refresh();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Envoi impossible");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Envoi…" : "Envoyer la facture"}
      </button>
    </Shell>
  );
}

export function TestModal({
  clients,
  onClose,
  onSaved,
}: {
  clients: HomeClient[];
  onClose: () => void;
  onSaved: (title: string, subtitle?: string) => void;
}) {
  const router = useRouter();
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [testSlug, setTestSlug] = useState(BYOUND_CARE_TESTS[0].slug);
  const [busy, setBusy] = useState(false);
  return (
    <Shell title="Envoyer un test" subtitle="Choisissez d’abord le client, puis le questionnaire." onClose={onClose}>
      <div className="grid gap-3">
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Client
          <select className={selectField} value={clientId} onChange={(event) => setClientId(event.target.value)}>
            <option value="">Choisir un client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {clientLabel(client)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-extrabold text-[#A79AA3]">
          Test
          <select className={selectField} value={testSlug} onChange={(event) => setTestSlug(event.target.value)}>
            {BYOUND_CARE_TESTS.map((test) => (
              <option key={test.slug} value={test.slug}>
                {test.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="button"
        disabled={busy}
        className="mt-5 h-12 rounded-full bg-[#E9B8C2] px-6 text-sm font-extrabold text-[#2A1D24]"
        onClick={async () => {
          if (!clientId) {
            toast.error("Choisissez un client.");
            return;
          }
          setBusy(true);
          try {
            const res = await fetch("/api/expert/care/tests/send", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ clientId, testSlug }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
            onSaved("Test envoyé", json.emailed ? "Le client a reçu le lien." : json.emailError);
            router.refresh();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Envoi impossible");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Envoi…" : "Envoyer"}
      </button>
    </Shell>
  );
}

export function ImportModal({ onClose, onSaved }: { onClose: () => void; onSaved: (title: string, subtitle?: string) => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const download = () => {
    const blob = new Blob([CARE_CLIENT_CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "clients-byound-care.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Shell title="Importer des clients" subtitle="Export patients ou agenda cabinet (CSV), ou modèle Byound." onClose={onClose}>
      <button type="button" onClick={download} className="h-11 rounded-full bg-[#1B171D] px-5 text-sm font-extrabold text-[#F4EEF1]">
        Télécharger le modèle
      </button>
      <label className="mt-4 flex h-28 cursor-pointer items-center justify-center rounded-[20px] border border-dashed border-[#2E2830] bg-[#1B171D] text-sm font-extrabold text-[#E9B8C2]">
        {busy ? "Import…" : "Choisir un fichier CSV"}
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setBusy(true);
            try {
              const res = await fetch("/api/expert/care/clients/import", {
                method: "POST",
                headers: { "Content-Type": "text/csv; charset=utf-8" },
                body: await file.text(),
              });
              const json = await res.json();
              if (!res.ok) throw new Error(json.error ?? "Import impossible");
              const imported = Number(json.imported ?? 0);
              const agenda = json.kind === "agenda";
              if (imported > 0) {
                onSaved(
                  agenda
                    ? imported > 1
                      ? `${imported} rendez-vous importés`
                      : "Rendez-vous importé"
                    : imported > 1
                      ? `${imported} clients importés`
                      : "Client importé",
                );
                router.refresh();
              } else {
                toast.error(agenda ? "Aucun rendez-vous importé." : "Aucun client importé.");
              }
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Import impossible");
            } finally {
              setBusy(false);
              if (input.current) input.current.value = "";
            }
          }}
        />
      </label>
    </Shell>
  );
}
