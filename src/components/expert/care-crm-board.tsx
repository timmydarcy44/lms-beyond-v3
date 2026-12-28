"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BYOUND_CARE_TESTS } from "@/lib/expert/care-tests";
import { type CarePrestation } from "@/lib/expert/care-prestations";
import { CARE_FOLLOW_UPS, followUpLabel, parseFollowUp, type CareFollowUp, validateCareClient } from "@/lib/expert/care-client-fields";
import { CARE_CLIENT_CSV_TEMPLATE } from "@/lib/expert/care-client-csv";
import { centsToInput } from "@/lib/entreprise/offer-conditions";
import { EmptyState, ExpertPageFrame, ExpertPageHeader, ExpertPrimaryButton } from "@/components/expert/expert-ui";
import { AppleSuccessOverlay } from "@/components/expert/apple-success-overlay";
import { CareInvoicePreview } from "@/components/expert/care-invoice-preview";
import type { CareInvoicePdfInput } from "@/lib/expert/care-invoice";

type Client = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  notes: string | null;
  address_line?: string | null;
  postal_code?: string | null;
  city?: string | null;
  follow_up?: string | null;
  child_one_first_name?: string | null;
  child_one_last_name?: string | null;
  child_two_first_name?: string | null;
  child_two_last_name?: string | null;
};

type Invite = { id: string; client_id: string; test_slug: string; sent_at: string | null; completed_at: string | null };
type Invoice = { id: string; client_id: string; designation: string; amount_cents: number; status: string; sent_at: string | null };
type InvoiceIssuer = {
  expertName: string;
  expertHeadline: string | null;
  expertEmail: string | null;
  legalName: string | null;
  siret: string | null;
  taxIdKind?: "siret" | "siren";
  legalAddress: string | null;
  legalPhone: string | null;
  legalEmail: string | null;
  vatLiable: boolean;
  nextInvoiceNumber?: string;
};
type ResponseRow = {
  id: string;
  client_id: string;
  test_slug: string;
  score?: number | null;
  score_label: string | null;
  synthesis: string | null;
  submitted_at: string;
};

const field = "h-12 w-full rounded-2xl border border-[#1E2130] bg-[#12141A] px-4 text-sm text-[#F4F5F7] outline-none";
const selectField =
  "h-12 w-full rounded-2xl border border-[#E3E0D8] bg-white px-4 text-sm font-semibold text-[#07080B] outline-none";

function labelOf(client: Client) {
  return [client.first_name, client.last_name].filter(Boolean).join(" ").trim() || client.email;
}

export function CareCrmBoard({ mode }: { mode: "crm" | "tests" | "factures" }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [responses, setResponses] = useState<ResponseRow[]>([]);
  const [hint, setHint] = useState<string | null>(null);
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
  const [invoiceAddress, setInvoiceAddress] = useState("");
  const [invoicePostal, setInvoicePostal] = useState("");
  const [invoiceCity, setInvoiceCity] = useState("");
  const [clientId, setClientId] = useState("");
  const [testSlug, setTestSlug] = useState(BYOUND_CARE_TESTS[0].slug);
  const [sessionPrice, setSessionPrice] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const [prestations, setPrestations] = useState<CarePrestation[]>([]);
  const [invoiceLines, setInvoiceLines] = useState<Array<{ key: string; id: string; label: string; price: string }>>([]);
  const [addPrestationId, setAddPrestationId] = useState("");
  const [issuer, setIssuer] = useState<InvoiceIssuer | null>(null);
  const [busy, setBusy] = useState(false);
  const csvInput = useRef<HTMLInputElement>(null);
  const previewIssuedAt = useRef(new Date());
  const [success, setSuccess] = useState<{ title: string; subtitle?: string } | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const load = async () => {
    const [c, t, i, r, p] = await Promise.all([
      fetch("/api/expert/care/clients", { cache: "no-store" }).then((res) => res.json()),
      fetch("/api/expert/care/tests", { cache: "no-store" }).then((res) => res.json()),
      fetch("/api/expert/care/invoices", { cache: "no-store" }).then((res) => res.json()),
      fetch("/api/expert/care/synthese", { cache: "no-store" }).then((res) => res.json()),
      fetch("/api/expert/care/prestations", { cache: "no-store" }).then((res) => res.json()),
    ]);
    setClients(c.clients ?? []);
    setInvites(t.invites ?? []);
    setInvoices(i.invoices ?? []);
    setResponses(r.responses ?? []);
    setHint(c.error || t.error || i.error || r.error || p.error || null);
    const catalog = Array.isArray(p.prestations) && p.prestations.length ? p.prestations : i.prestations;
    if (Array.isArray(catalog)) setPrestations(catalog);
    if (typeof i.sessionPriceCents === "number") setSessionPrice(centsToInput(i.sessionPriceCents));
    if (i.issuer) setIssuer(i.issuer);
    const nextClientId = clientId || c.clients?.[0]?.id || "";
    if (!clientId && nextClientId) setClientId(nextClientId);
    const member = (c.clients ?? []).find((item: Client) => item.id === nextClientId);
    if (member) {
      setInvoiceAddress(member.address_line ?? "");
      setInvoicePostal(member.postal_code ?? "");
      setInvoiceCity(member.city ?? "");
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const downloadCsvTemplate = () => {
    const blob = new Blob([CARE_CLIENT_CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "clients-byound-care.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const importCsv = async (file: File) => {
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
      const skipped = Array.isArray(json.skipped) ? json.skipped : [];
      const agenda = json.kind === "agenda";
      if (imported > 0) {
        setSuccess({
          title: agenda
            ? imported > 1
              ? `${imported} rendez-vous importés`
              : "Rendez-vous importé"
            : imported > 1
              ? `${imported} clients importés`
              : "Client importé",
          subtitle: skipped.length
            ? `${skipped.length} ligne${skipped.length > 1 ? "s" : ""} ignorée${skipped.length > 1 ? "s" : ""}.`
            : agenda
              ? "Les rendez-vous passés et à venir sont dans l’agenda et les fiches."
              : "Les clients sont dans le CRM.",
        });
      } else {
        const first = skipped[0];
        toast.error(first ? `Ligne ${first.line} : ${first.reason}` : agenda ? "Aucun rendez-vous importé." : "Aucun client importé.");
      }
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import impossible");
    } finally {
      setBusy(false);
      if (csvInput.current) csvInput.current.value = "";
    }
  };

  const addClient = async () => {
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
      setSuccess({ title: "Client enregistré", subtitle: "Le membre est dans votre CRM." });
      setFirst("");
      setLast("");
      setEmail("");
      setPhone("");
      setAddressLine("");
      setPostalCode("");
      setCity("");
      setFollowUp("self");
      setChildOneFirst("");
      setChildOneLast("");
      setChildTwoFirst("");
      setChildTwoLast("");
      setAddOpen(false);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Création impossible");
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/expert/care/tests/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, testSlug }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
      setSuccess({
        title: json.emailed ? "Test envoyé" : "Lien créé",
        subtitle: json.emailed ? "Le client a reçu le test par e-mail." : json.emailError ?? "Le lien est prêt.",
      });
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  };

  const sendInvoice = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/expert/care/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          sessionPrice,
          extras,
          lines: invoiceLines.map((line) => ({ id: line.id, label: line.label, amount: line.price })),
          address_line: invoiceAddress,
          postal_code: invoicePostal,
          city: invoiceCity,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
      setSuccess({
        title: json.emailed ? "Facture envoyée" : "Facture enregistrée",
        subtitle: json.emailed ? "Le PDF nominatif a été envoyé au client." : json.emailError,
      });
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  };

  const selectedClient = clients.find((item) => item.id === clientId) ?? null;
  const previewLines = invoiceLines
    .map((line) => ({
      key: line.key,
      label: line.label,
      cents: Math.round((Number(line.price.replace(",", ".")) || 0) * 100),
    }))
    .filter((line) => line.cents > 0);
  const previewInvoice: CareInvoicePdfInput | null = selectedClient
    ? {
        invoiceNumber: issuer?.nextInvoiceNumber || "1",
        issuedAt: previewIssuedAt.current,
        expertName: issuer?.expertName ?? "",
        expertHeadline: issuer?.expertHeadline ?? null,
        expertEmail: issuer?.legalEmail ?? issuer?.expertEmail ?? null,
        legalName: issuer?.legalName ?? null,
        siret: issuer?.siret ?? null,
        taxIdKind: issuer?.taxIdKind ?? null,
        legalAddress: issuer?.legalAddress ?? null,
        legalPhone: issuer?.legalPhone ?? null,
        legalEmail: issuer?.legalEmail ?? null,
        vatLiable: issuer?.vatLiable ?? false,
        clientFirstName: selectedClient.first_name,
        clientLastName: selectedClient.last_name,
        clientEmail: selectedClient.email,
        clientAddressLine: invoiceAddress,
        clientPostalCode: invoicePostal,
        clientCity: invoiceCity,
        followUpLabel: followUpLabel(selectedClient),
        lines: previewLines,
      }
    : null;

  const downloadPdfPreview = async () => {
    if (!clientId || !previewLines.length) {
      toast.error("Ajoutez un client et au moins une prestation.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/expert/care/invoices/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          lines: invoiceLines.map((line) => ({ id: line.id, label: line.label, amount: line.price })),
          address_line: invoiceAddress,
          postal_code: invoicePostal,
          city: invoiceCity,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? "Aperçu PDF impossible");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Aperçu PDF impossible");
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<typeof mode, { title: string; subtitle: string }> = {
    crm: { title: "Mes clients", subtitle: "Identité du client, adresse, téléphone. Import CSV patients ou agenda cabinet." },
    tests: { title: "Byound tests", subtitle: "MAI, soft skills et stress académique — envoi depuis Mes clients, réponses conservées, synthèse générée sur demande." },
    factures: { title: "Facturation", subtitle: "Chaque facture est émise à votre nom (SIRET, adresse, TVA), pas au nom de Byound." },
  };

  return (
    <ExpertPageFrame>
      <AppleSuccessOverlay
        open={Boolean(success)}
        title={success?.title ?? ""}
        subtitle={success?.subtitle}
        onClose={() => setSuccess(null)}
      />
      <ExpertPageHeader
        title={titles[mode].title}
        subtitle={titles[mode].subtitle}
        action={
          mode === "crm" ? (
            <>
              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#1E2130] px-5 text-sm font-extrabold text-[#F4F5F7]"
              >
                Modèle CSV
              </button>
              <label className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#1E2130] px-5 text-sm font-extrabold text-[#F4F5F7]">
                {busy ? "Import…" : "Importer un CSV"}
                <input
                  ref={csvInput}
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void importCsv(file);
                  }}
                />
              </label>
              <ExpertPrimaryButton onClick={() => setAddOpen(true)}>Ajouter un client</ExpertPrimaryButton>
            </>
          ) : undefined
        }
      />
      {hint ? <p className="mb-6 rounded-[24px] bg-[#12141A] p-4 text-sm text-[#FFB4B8]">{hint}</p> : null}

      {mode === "crm" ? (
        <div className="space-y-6">
          {addOpen ? (
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="add-client-title">
              <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-[#12141A] p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p id="add-client-title" className="text-xl font-extrabold">Ajouter un client</p>
                    <p className="mt-1 text-sm text-[#9096A3]">Identité, adresse, téléphone, et enfants suivis le cas échéant.</p>
                  </div>
                  <button type="button" onClick={() => setAddOpen(false)} className="rounded-full bg-[#1E2130] px-3 py-1 text-sm font-extrabold">
                    Fermer
                  </button>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-extrabold text-[#9096A3]">
                    Prénom
                    <input className={`${field} mt-1`} value={first} onChange={(event) => setFirst(event.target.value)} required />
                  </label>
                  <label className="text-xs font-extrabold text-[#9096A3]">
                    Nom
                    <input className={`${field} mt-1`} value={last} onChange={(event) => setLast(event.target.value)} required />
                  </label>
                  <label className="text-xs font-extrabold text-[#9096A3]">
                    Adresse e-mail
                    <input className={`${field} mt-1`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                  </label>
                  <label className="text-xs font-extrabold text-[#9096A3]">
                    Numéro de téléphone
                    <input className={`${field} mt-1`} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required />
                  </label>
                  <label className="text-xs font-extrabold text-[#9096A3] sm:col-span-2">
                    Adresse postale
                    <input className={`${field} mt-1`} value={addressLine} onChange={(event) => setAddressLine(event.target.value)} required />
                  </label>
                  <label className="text-xs font-extrabold text-[#9096A3]">
                    Code postal
                    <input className={`${field} mt-1`} value={postalCode} onChange={(event) => setPostalCode(event.target.value)} required />
                  </label>
                  <label className="text-xs font-extrabold text-[#9096A3]">
                    Ville
                    <input className={`${field} mt-1`} value={city} onChange={(event) => setCity(event.target.value)} required />
                  </label>
                  <label className="text-xs font-extrabold text-[#9096A3] sm:col-span-2">
                    Le suivi concerne
                    <select
                      className={`${selectField} mt-1`}
                      value={followUp}
                      onChange={(event) => setFollowUp(parseFollowUp(event.target.value))}
                    >
                      {CARE_FOLLOW_UPS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                  {followUp !== "self" ? (
                    <>
                      <label className="text-xs font-extrabold text-[#9096A3]">
                        Prénom de l&apos;enfant
                        <input className={`${field} mt-1`} value={childOneFirst} onChange={(event) => setChildOneFirst(event.target.value)} required />
                      </label>
                      <label className="text-xs font-extrabold text-[#9096A3]">
                        Nom de l&apos;enfant
                        <input className={`${field} mt-1`} value={childOneLast} onChange={(event) => setChildOneLast(event.target.value)} required />
                      </label>
                    </>
                  ) : null}
                  {followUp === "two_children" ? (
                    <>
                      <label className="text-xs font-extrabold text-[#9096A3]">
                        Prénom du second enfant
                        <input className={`${field} mt-1`} value={childTwoFirst} onChange={(event) => setChildTwoFirst(event.target.value)} required />
                      </label>
                      <label className="text-xs font-extrabold text-[#9096A3]">
                        Nom du second enfant
                        <input className={`${field} mt-1`} value={childTwoLast} onChange={(event) => setChildTwoLast(event.target.value)} required />
                      </label>
                    </>
                  ) : null}
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  <ExpertPrimaryButton onClick={() => void addClient()}>{busy ? "Enregistrement…" : "Enregistrer"}</ExpertPrimaryButton>
                  <button type="button" onClick={() => setAddOpen(false)} className="h-11 rounded-full bg-[#1E2130] px-5 text-sm font-extrabold">
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          ) : null}
          {clients.length === 0 ? (
            <EmptyState title="Aucun membre" text="Ajoutez un premier contact pour envoyer tests et factures." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {clients.map((client) => {
                const clientResults = responses.filter((row) => row.client_id === client.id);
                return (
                <article key={client.id} className="rounded-[24px] bg-[#12141A] p-5">
                  <Link href={`/dashboard/praticien/dossiers/${client.id}`} className="block">
                    <p className="text-lg font-extrabold">{labelOf(client)}</p>
                    <p className="mt-1 text-sm text-[#B5BAC6]">{client.email}</p>
                    {client.phone ? <p className="text-sm text-[#9096A3]">{client.phone}</p> : null}
                    {client.address_line || client.city ? (
                      <p className="mt-1 text-sm text-[#9096A3]">
                        {[client.address_line, [client.postal_code, client.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-[#FFB4B8]">Adresse postale à renseigner pour facturer</p>
                    )}
                    {followUpLabel(client) ? <p className="mt-2 text-sm font-semibold text-[#F4F5F7]">{followUpLabel(client)}</p> : null}
                    <p className="mt-3 text-xs font-extrabold text-[#FF4B4B]">
                      {clientResults.length
                        ? `${clientResults.length} résultat${clientResults.length > 1 ? "s" : ""} de test — ouvrir la fiche`
                        : "Ouvrir la fiche"}
                    </p>
                  </Link>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/dashboard/praticien/tests" className="rounded-full bg-[#1E2130] px-3 py-1.5 text-xs font-extrabold">
                      Envoyer un test
                    </Link>
                    <Link href="/dashboard/praticien/facturation" className="rounded-full bg-[#F4F5F7] px-3 py-1.5 text-xs font-extrabold text-[#07080B]">
                      Créer une facture
                    </Link>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {mode === "tests" ? (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <select className={selectField} value={clientId} onChange={(event) => setClientId(event.target.value)} aria-label="Membre CRM">
              <option value="">Choisir un membre</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{labelOf(client)}</option>
              ))}
            </select>
            <select className={selectField} value={testSlug} onChange={(event) => setTestSlug(event.target.value)} aria-label="Test">
              {BYOUND_CARE_TESTS.map((test) => (
                <option key={test.slug} value={test.slug}>{test.title}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <ExpertPrimaryButton onClick={() => void sendTest()}>{busy ? "Envoi…" : "Envoyer le test"}</ExpertPrimaryButton>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {BYOUND_CARE_TESTS.map((test) => (
              <article key={test.slug} className="rounded-[24px] bg-[#12141A] p-5">
                <p className="text-lg font-extrabold">{test.title}</p>
                <p className="mt-2 text-sm text-[#B5BAC6]">{test.description}</p>
                <p className="mt-3 text-xs text-[#9096A3]">{test.minutes} min</p>
              </article>
            ))}
          </div>
          <ul className="space-y-2">
            {invites.map((invite) => {
              const member = clients.find((item) => item.id === invite.client_id);
              const test = BYOUND_CARE_TESTS.find((item) => item.slug === invite.test_slug);
              const result = responses.find((row) => row.client_id === invite.client_id && row.test_slug === invite.test_slug);
              const done = Boolean(invite.completed_at || result);
              return (
                <li key={invite.id} className="rounded-[24px] bg-[#12141A] p-4 text-sm">
                  <Link href={invite.client_id ? `/dashboard/praticien/dossiers/${invite.client_id}` : "/dashboard/praticien/dossiers"} className="block">
                    <span className="font-extrabold">{test?.title ?? invite.test_slug}</span>
                    <span className="text-[#B5BAC6]">
                      {" "}
                      · {member ? labelOf(member) : "Membre"} · {done ? "Complété" : "Envoyé"}
                    </span>
                    {done ? <span className="mt-1 block text-xs font-extrabold text-[#FF4B4B]">Résultat sur la fiche client</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {mode === "factures" ? (
        <div className="space-y-6">
          <select
            className={selectField}
            value={clientId}
            onChange={(event) => {
              const nextId = event.target.value;
              setClientId(nextId);
              const member = clients.find((item) => item.id === nextId);
              setInvoiceAddress(member?.address_line ?? "");
              setInvoicePostal(member?.postal_code ?? "");
              setInvoiceCity(member?.city ?? "");
            }}
            aria-label="Membre CRM"
          >
            <option value="">Choisir un membre</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{labelOf(client)}</option>
            ))}
          </select>
          {selectedClient ? (
            <div className="rounded-[24px] bg-[#12141A] p-5 text-sm">
              <p className="font-extrabold">Destinataire (repris sur la facture)</p>
              <p className="mt-2">{labelOf(selectedClient)}</p>
              <p className="text-[#B5BAC6]">{selectedClient.email}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input className={`${field} sm:col-span-2`} placeholder="Adresse postale" value={invoiceAddress} onChange={(event) => setInvoiceAddress(event.target.value)} />
                <input className={field} placeholder="Code postal" value={invoicePostal} onChange={(event) => setInvoicePostal(event.target.value)} />
                <input className={field} placeholder="Ville" value={invoiceCity} onChange={(event) => setInvoiceCity(event.target.value)} />
              </div>
            </div>
          ) : null}
          <div className="rounded-[24px] bg-[#12141A] p-5">
            <p className="text-sm font-extrabold">Prestations</p>
            <p className="mt-1 text-xs text-[#9096A3]">Les tarifs de « Mes prestations » sont préremplis. Vous pouvez les modifier pour cette facture.</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <select className={selectField} value={addPrestationId} onChange={(event) => setAddPrestationId(event.target.value)} aria-label="Ajouter une prestation">
                <option value="">Choisir une prestation</option>
                {prestations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                    {item.cents == null ? " · prix libre" : ` · ${(item.cents / 100).toLocaleString("fr-FR")} €`}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="h-12 shrink-0 rounded-full bg-[#F4F5F7] px-5 text-sm font-extrabold text-[#07080B]"
                onClick={() => {
                  const item = prestations.find((row) => row.id === addPrestationId);
                  if (!item) return;
                  setInvoiceLines((current) => [
                    ...current,
                    {
                      key: `${item.id}-${Date.now()}`,
                      id: item.id,
                      label: item.label,
                      price: item.cents == null ? "" : centsToInput(item.cents),
                    },
                  ]);
                  setAddPrestationId("");
                }}
              >
                Ajouter
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {invoiceLines.length === 0 ? (
                <p className="text-sm text-[#9096A3]">Ajoutez au moins une prestation.</p>
              ) : (
                invoiceLines.map((line) => (
                  <div key={line.key} className="grid gap-2 rounded-2xl bg-[#0B0C10] p-3 sm:grid-cols-[1fr_7rem_auto]">
                    <input
                      className={field}
                      value={line.label}
                      onChange={(event) =>
                        setInvoiceLines((current) =>
                          current.map((row) => (row.key === line.key ? { ...row, label: event.target.value } : row)),
                        )
                      }
                    />
                    <input
                      className={field}
                      value={line.price}
                      inputMode="decimal"
                      placeholder="€"
                      onChange={(event) =>
                        setInvoiceLines((current) =>
                          current.map((row) => (row.key === line.key ? { ...row, price: event.target.value } : row)),
                        )
                      }
                    />
                    <button
                      type="button"
                      className="text-xs font-bold text-[#9096A3]"
                      onClick={() => setInvoiceLines((current) => current.filter((row) => row.key !== line.key))}
                    >
                      Retirer
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="rounded-[24px] border border-[#1E2130] bg-[#0B0C10] p-5 text-sm">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-extrabold">Aperçu de la facture</p>
                <p className="mt-1 text-xs text-[#9096A3]">
                  Document identique au PDF joint à l’e-mail client (mentions légales, TVA, coordonnées entreprise).
                </p>
              </div>
              <button
                type="button"
                className="h-10 rounded-full bg-[#1E2130] px-4 text-xs font-extrabold"
                onClick={() => void downloadPdfPreview()}
              >
                Ouvrir le PDF
              </button>
            </div>
            {!issuer?.legalName && !issuer?.siret ? (
              <p className="mt-3 text-xs text-[#FFB4B8]">
                Complétez{" "}
                <Link href="/dashboard/praticien/profil?edit=1#entreprise" className="font-extrabold underline">
                  Mon entreprise
                </Link>{" "}
                pour faire figurer SIRET, adresse et TVA sur la facture.
              </p>
            ) : null}
            {previewInvoice ? (
              <div className="mt-4">
                <CareInvoicePreview input={previewInvoice} />
              </div>
            ) : (
              <p className="mt-3 text-[#9096A3]">Choisissez un membre pour prévisualiser la facture.</p>
            )}
          </div>
          <ExpertPrimaryButton onClick={() => void sendInvoice()}>{busy ? "Envoi…" : "Envoyer la facture"}</ExpertPrimaryButton>
          {invoices.length === 0 ? (
            <EmptyState title="Aucune facture" text="Choisissez un client, le tarif de séance et les tests à facturer." />
          ) : (
            <ul className="space-y-2">
              {invoices.map((invoice) => {
                const member = clients.find((item) => item.id === invoice.client_id);
                return (
                  <li key={invoice.id} className="rounded-[24px] bg-[#12141A] p-4 text-sm">
                    <span className="font-extrabold">{invoice.designation}</span>
                    <span className="text-[#B5BAC6]"> · {member ? labelOf(member) : "Membre"} · {invoice.status}{invoice.amount_cents ? ` · ${(invoice.amount_cents / 100).toLocaleString("fr-FR")} €` : ""}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </ExpertPageFrame>
  );
}
