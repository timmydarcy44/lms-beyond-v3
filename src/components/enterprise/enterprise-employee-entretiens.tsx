"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { isVirtualFollowEmployeeId, upsertDemoFollowDocument } from "@/lib/entreprise/follow-demo-store";
import { cn } from "@/lib/utils";

export type HrDocument = {
  id: string;
  document_type: string;
  title: string;
  document_date: string | null;
  notes: string | null;
  file_url: string | null;
  file_name: string | null;
  created_at: string;
};

export type InterviewDetails = {
  participants: string;
  location: string;
  time: string;
  employee_feedback: string;
  hr_feedback: string;
  extra_notes: string;
  employee_message: string;
  summary: string;
  stored_data: string;
  status: "planned" | "in_progress" | "done";
  signature_token?: string;
  signature_requested_at?: string;
  signed_at?: string;
  signed_name?: string;
};

const DOC_TYPE_LABEL: Record<string, string> = {
  entretien_individuel: "Entretien individuel",
  entretien_professionnel: "Entretien professionnel",
  entretien_parcours: "Entretien de parcours",
  entretien_annuel: "Entretien annuel",
  bilan_annuel: "Bilan annuel",
  autre: "Autre",
};

const EMPTY_DETAILS: InterviewDetails = {
  participants: "",
  location: "",
  time: "",
  employee_feedback: "",
  hr_feedback: "",
  extra_notes: "",
  employee_message: "",
  summary: "",
  stored_data: "",
  status: "planned",
};

type FormState = {
  document_type: string;
  title: string;
  document_date: string;
  details: InterviewDetails;
};

const EMPTY_FORM: FormState = {
  document_type: "entretien_individuel",
  title: "",
  document_date: "",
  details: EMPTY_DETAILS,
};

export function parseInterviewDetails(notes: string | null | undefined): InterviewDetails {
  if (!notes?.trim()) return { ...EMPTY_DETAILS };
  try {
    const parsed = JSON.parse(notes) as Partial<InterviewDetails> & { kind?: string };
    if (parsed && typeof parsed === "object") {
      return {
        participants: String(parsed.participants ?? ""),
        location: String(parsed.location ?? ""),
        time: String(parsed.time ?? ""),
        employee_feedback: String(parsed.employee_feedback ?? ""),
        hr_feedback: String(parsed.hr_feedback ?? ""),
        extra_notes: String(parsed.extra_notes ?? (parsed.kind ? "" : notes)),
        employee_message: String(parsed.employee_message ?? ""),
        summary: String(parsed.summary ?? ""),
        stored_data: String(parsed.stored_data ?? ""),
        status:
          parsed.signed_at
            ? "done"
            : parsed.status === "in_progress" || parsed.status === "done" || parsed.status === "planned"
              ? parsed.status
              : "planned",
        signature_token: parsed.signature_token ? String(parsed.signature_token) : undefined,
        signature_requested_at: parsed.signature_requested_at
          ? String(parsed.signature_requested_at)
          : undefined,
        signed_at: parsed.signed_at ? String(parsed.signed_at) : undefined,
        signed_name: parsed.signed_name ? String(parsed.signed_name) : undefined,
      };
    }
  } catch {
    // notes libres historiques
  }
  return { ...EMPTY_DETAILS, extra_notes: notes };
}

export function serializeInterviewDetails(details: InterviewDetails): string {
  return JSON.stringify({
    kind: "entretien_v1",
    participants: details.participants.trim(),
    location: details.location.trim(),
    time: details.time.trim(),
    employee_feedback: details.employee_feedback.trim(),
    hr_feedback: details.hr_feedback.trim(),
    extra_notes: details.extra_notes.trim(),
    employee_message: details.employee_message.trim(),
    summary: details.summary.trim(),
    stored_data: details.stored_data.trim(),
    status: details.status,
    signature_token: details.signature_token || undefined,
    signature_requested_at: details.signature_requested_at || undefined,
    signed_at: details.signed_at || undefined,
    signed_name: details.signed_name || undefined,
  });
}

function defaultTitle(type: string, date: string) {
  const label = DOC_TYPE_LABEL[type] ?? "Entretien";
  if (!date) return label;
  return `${label} — ${new Date(date).toLocaleDateString("fr-FR")}`;
}

type Props = {
  employeeId: string;
  employeeName: string;
  employeeFirstName?: string | null;
  documents: HrDocument[];
  onDocumentsChange: (docs: HrDocument[]) => void;
  openSignal?: number;
  hideSection?: boolean;
  openDocId?: string | null;
};

export function EnterpriseEmployeeEntretiensSection({
  employeeId,
  employeeName,
  employeeFirstName,
  documents,
  onDocumentsChange,
  openSignal = 0,
  hideSection = false,
  openDocId = null,
}: Props) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [savedDocId, setSavedDocId] = useState<string | null>(null);
  const [sendingSignature, setSendingSignature] = useState(false);
  const [hrName, setHrName] = useState("");
  const [requestSignature, setRequestSignature] = useState(false);
  const [participantsEdited, setParticipantsEdited] = useState(false);
  const [mode, setMode] = useState<"plan" | "session">("plan");
  const [summarizing, setSummarizing] = useState(false);

  const signatureLabel = employeeFirstName?.trim()
    ? `Envoyer à ${employeeFirstName.trim()} pour signature`
    : "Envoyer au collaborateur pour signature";

  const defaultParticipants = (name: string) => {
    const hr = name.trim() ? `${name.trim()} (RH)` : "Responsable RH";
    const employee = employeeName.trim() || "Collaborateur";
    return `${hr}, ${employee}`;
  };

  useEffect(() => {
    if (!openSignal) return;
    openCreate();
    // Le signal vient du bouton Planifier de l'onglet Suivi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignal]);

  const notifyOpened = (docId: string) => {
    void fetch(`/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/interviews/open`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docId, firstName: employeeFirstName }),
    }).catch(() => undefined);
  };

  useEffect(() => {
    if (!openDocId) return;
    const doc = documents.find((row) => row.id === openDocId);
    if (!doc) return;
    openEdit(doc, "session");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openDocId, documents]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/dashboard/entreprise/viewer")
      .then((res) => res.json())
      .then((json: { displayName?: string }) => {
        const name = String(json.displayName ?? "").trim();
        if (!cancelled && name && name !== "—") setHrName(name);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open || editingId || participantsEdited) return;
    const participants = defaultParticipants(hrName);
    setForm((prev) =>
      prev.details.participants === participants
        ? prev
        : { ...prev, details: { ...prev.details, participants } },
    );
  }, [open, editingId, participantsEdited, hrName, employeeName]);

  const entretiens = useMemo(
    () =>
      documents.filter((d) =>
        [
          "entretien_individuel",
          "entretien_professionnel",
          "entretien_parcours",
          "entretien_annuel",
          "bilan_annuel",
          "autre",
        ].includes(d.document_type),
      ),
    [documents],
  );

  const openCreate = () => {
    setSavedDocId(null);
    setEditingId(null);
    setRequestSignature(false);
    setParticipantsEdited(false);
    setMode("plan");
    setForm({
      ...EMPTY_FORM,
      document_date: new Date().toISOString().slice(0, 10),
      title: "",
      details: { ...EMPTY_DETAILS, participants: defaultParticipants(hrName) },
    });
    setOpen(true);
  };

  const openEdit = (doc: HrDocument, preferredMode?: "plan" | "session") => {
    setSavedDocId(null);
    setRequestSignature(false);
    setParticipantsEdited(true);
    setEditingId(doc.id);
    const details = parseInterviewDetails(doc.notes);
    const today = new Date().toISOString().slice(0, 10);
    const sessionReady =
      details.status === "in_progress" ||
      details.status === "done" ||
      Boolean(details.hr_feedback || details.employee_feedback || details.summary) ||
      (doc.document_date ? doc.document_date <= today : false);
    const nextMode = preferredMode ?? (sessionReady ? "session" : "plan");
    setMode(nextMode);
    setForm({
      document_type: doc.document_type || "entretien_individuel",
      title: doc.title,
      document_date: doc.document_date ?? "",
      details,
    });
    setOpen(true);
    if (nextMode === "session") notifyOpened(doc.id);
  };

  const sendSignatureRequest = async (docId: string) => {
    if (isVirtualFollowEmployeeId(employeeId)) {
      toast.success("Entretien enregistré. Signature notée sur cette fiche démo.");
      setOpen(false);
      return;
    }
    setSendingSignature(true);
    try {
      const res = await fetch(
        `/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/signature`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ docId }),
        },
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
      toast.success("Entretien enregistré. Demande de signature envoyée.");
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Envoi impossible");
      setSavedDocId(docId);
    } finally {
      setSendingSignature(false);
    }
  };

  const notifyInvite = async (docId: string) => {
    const res = await fetch(
      `/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/interviews/invite`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docId,
          title: form.title.trim() || defaultTitle(form.document_type, form.document_date),
          document_date: form.document_date,
          time: form.details.time,
          location: form.details.location,
          participants: form.details.participants,
          message: form.details.employee_message,
        }),
      },
    );
    const json = (await res.json()) as { mailed_employee?: boolean; mailed_hr?: boolean; demo?: boolean; error?: string };
    if (!res.ok) throw new Error(json.error ?? "Convocation impossible");
    if (json.demo) {
      toast.success("Entretien planifié. Convocation simulée sur cette fiche démo.");
      return;
    }
    const bits = [
      json.mailed_employee ? "collaborateur notifié" : null,
      json.mailed_hr ? "RH notifiée" : null,
    ].filter(Boolean);
    toast.success(bits.length ? `Entretien planifié · ${bits.join(" · ")}` : "Entretien planifié (e-mail seulement vers les adresses de test).");
  };

  const save = async () => {
    const title = form.title.trim() || defaultTitle(form.document_type, form.document_date);
    if (!form.document_date) {
      toast.error("La date est requise");
      return;
    }
    if (mode === "plan" && !form.details.time) {
      toast.error("L'heure est requise");
      return;
    }
    const details = {
      ...form.details,
      status: mode === "session" ? (form.details.signed_at ? "done" : "in_progress") : "planned",
    };
    setSaving(true);
    try {
      const notes = serializeInterviewDetails(details);
      const isDemo = isVirtualFollowEmployeeId(employeeId);

      if (isDemo) {
        const nextDoc: HrDocument = {
          id: editingId ?? `edgebs-entretien-${Date.now()}`,
          document_type: form.document_type,
          title,
          document_date: form.document_date,
          notes,
          file_url: null,
          file_name: null,
          created_at: new Date().toISOString(),
        };
        upsertDemoFollowDocument(employeeId, nextDoc);
        if (editingId) {
          onDocumentsChange(documents.map((d) => (d.id === editingId ? { ...d, ...nextDoc, id: editingId } : d)));
        } else {
          onDocumentsChange([nextDoc, ...documents]);
        }
        if (mode === "plan") {
          await fetch(`/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/interviews/invite`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              docId: nextDoc.id,
              title,
              document_date: form.document_date,
              time: form.details.time,
              location: form.details.location,
              participants: form.details.participants,
              message: form.details.employee_message,
            }),
          });
          toast.success("Entretien planifié. Convocation simulée sur cette fiche démo.");
          setOpen(false);
          return;
        }
        if (requestSignature) {
          await sendSignatureRequest(nextDoc.id);
          return;
        }
        toast.success(editingId ? "Compte rendu enregistré" : "Entretien ajouté");
        setOpen(false);
        return;
      }

      if (editingId) {
        const res = await fetch(
          `/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/documents`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              docId: editingId,
              document_type: form.document_type,
              title,
              document_date: form.document_date,
              notes,
            }),
          },
        );
        const json = (await res.json()) as { document?: HrDocument; error?: string };
        if (!res.ok || !json.document) throw new Error(json.error ?? "Erreur");
        onDocumentsChange(documents.map((d) => (d.id === editingId ? json.document! : d)));
        if (mode === "plan") {
          await notifyInvite(editingId);
          setOpen(false);
          return;
        }
        if (requestSignature) {
          await sendSignatureRequest(editingId);
          return;
        }
        toast.success("Compte rendu enregistré");
        setOpen(false);
      } else {
        const formData = new FormData();
        formData.set("document_type", form.document_type);
        formData.set("title", title);
        formData.set("document_date", form.document_date);
        formData.set("notes", notes);
        const res = await fetch(
          `/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/documents`,
          { method: "POST", body: formData },
        );
        const json = (await res.json()) as { document?: HrDocument; error?: string };
        if (!res.ok || !json.document) throw new Error(json.error ?? "Erreur");
        onDocumentsChange([json.document, ...documents]);
        if (mode === "plan") {
          await notifyInvite(json.document.id);
          setOpen(false);
          return;
        }
        if (requestSignature) {
          await sendSignatureRequest(json.document.id);
          return;
        }
        toast.success("Compte rendu enregistré");
        setOpen(false);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (docId: string) => {
    if (!confirm("Supprimer cet entretien ?")) return;
    try {
      if (isVirtualFollowEmployeeId(employeeId)) {
        onDocumentsChange(documents.filter((d) => d.id !== docId));
        toast.success("Entretien supprimé");
        return;
      }
      const res = await fetch(
        `/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/documents?docId=${encodeURIComponent(docId)}`,
        { method: "DELETE" },
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Erreur");
      onDocumentsChange(documents.filter((d) => d.id !== docId));
      toast.success("Entretien supprimé");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    }
  };

  return (
    <>
    <section className={cn("rounded-2xl border border-gray-200 bg-white p-6 shadow-sm", hideSection && "hidden")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black tracking-tight text-gray-950">Entretiens &amp; bilans RH</h2>
          <p className="mt-1 text-sm text-gray-500">
            Planifiez (date, lieu, heure, participants), tenez le compte rendu, puis faites signer par OTP.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreate}
          className="rounded-full bg-[#0f766e] text-white hover:bg-[#0d9488]"
        >
          <Plus className="h-4 w-4" />
          Planifier un entretien
        </Button>
      </div>

      <ul className="mt-5 space-y-3">
        {entretiens.length === 0 ? (
          <li className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
            Aucun entretien enregistré.
          </li>
        ) : (
          entretiens.map((doc) => {
            const details = parseInterviewDetails(doc.notes);
            return (
              <li
                key={doc.id}
                className="rounded-2xl border border-gray-100 bg-[#fafafa] px-4 py-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-3">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">{doc.title}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {DOC_TYPE_LABEL[doc.document_type] ?? doc.document_type}
                          {doc.document_date
                            ? ` · ${new Date(doc.document_date).toLocaleDateString("fr-FR")}`
                            : ""}
                          {details.time ? ` · ${details.time}` : ""}
                          {` · ${details.signed_at ? "Signé" : details.status === "in_progress" ? "En cours" : "Planifié"}`}
                        </p>
                        {details.participants ? (
                          <p className="mt-2 flex items-start gap-1.5 text-sm text-gray-700">
                            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
                            {details.participants}
                          </p>
                        ) : null}
                        {details.location ? (
                          <p className="mt-1 flex items-start gap-1.5 text-sm text-gray-700">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
                            {details.location}
                          </p>
                        ) : null}
                        {(details.employee_feedback || details.hr_feedback) && (
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {details.employee_feedback ? (
                              <div className="rounded-xl bg-white px-3 py-2 text-xs text-gray-700">
                                <p className="font-bold uppercase tracking-wide text-gray-500">
                                  Retour collaborateur
                                </p>
                                <p className="mt-1 whitespace-pre-wrap">{details.employee_feedback}</p>
                              </div>
                            ) : null}
                            {details.hr_feedback ? (
                              <div className="rounded-xl bg-white px-3 py-2 text-xs text-gray-700">
                                <p className="font-bold uppercase tracking-wide text-gray-500">Retour RH</p>
                                <p className="mt-1 whitespace-pre-wrap">{details.hr_feedback}</p>
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {details.status === "planned" && !details.signed_at ? (
                      <button
                        type="button"
                        onClick={() => openEdit(doc, "session")}
                        className="rounded-full border border-[#E7E6E1] px-3 py-1 text-xs font-semibold text-[#0B0F1E]"
                      >
                        Tenir l&apos;entretien
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openEdit(doc)}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-teal-50 hover:text-teal-700"
                      aria-label="Modifier"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(doc.id)}
                      className={cn(
                        "rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600",
                      )}
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })
        )}
      </ul>
    </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-[24px]">
          <DialogHeader>
            <DialogTitle>
              {mode === "plan"
                ? editingId
                  ? "Modifier la convocation"
                  : "Planifier un entretien"
                : "Compte rendu d'entretien"}
            </DialogTitle>
            <DialogDescription>
              {mode === "plan"
                ? "Date, lieu, heure, participants et un message pour le collaborateur. Collaborateur et RH reçoivent un e-mail."
                : "Ce que dit la RH, ce que dit le collaborateur, synthèse IA, puis lien de signature OTP."}
            </DialogDescription>
            {editingId ? (
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode("plan")}
                  className={cn("rounded-full px-3 py-1 text-xs font-semibold", mode === "plan" ? "bg-[#0B0F1E] text-white" : "bg-[#F4F4F1]")}
                >
                  Convocation
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("session");
                    if (editingId) notifyOpened(editingId);
                  }}
                  className={cn("rounded-full px-3 py-1 text-xs font-semibold", mode === "session" ? "bg-[#0B0F1E] text-white" : "bg-[#F4F4F1]")}
                >
                  Compte rendu
                </button>
              </div>
            ) : null}
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Type</span>
              <select
                value={form.document_type}
                onChange={(e) => setForm((prev) => ({ ...prev, document_type: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              >
                <option value="entretien_individuel">Entretien individuel</option>
                <option value="entretien_professionnel">Entretien professionnel</option>
                <option value="entretien_parcours">Entretien de parcours</option>
                <option value="entretien_annuel">Entretien annuel</option>
                <option value="bilan_annuel">Bilan annuel</option>
                <option value="autre">Autre</option>
              </select>
            </label>

            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Titre</span>
              <Input
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Ex. Entretien individuel Q2"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Date</span>
              <Input
                type="date"
                value={form.document_date}
                onChange={(e) => setForm((prev) => ({ ...prev, document_date: e.target.value }))}
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Heure</span>
              <Input
                type="time"
                value={form.details.time}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, time: e.target.value },
                  }))
                }
              />
            </label>

            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Qui participe
              </span>
              <Input
                value={form.details.participants}
                placeholder="Responsable RH, collaborateur"
                onChange={(e) => {
                  setParticipantsEdited(true);
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, participants: e.target.value },
                  }));
                }}
              />
            </label>

            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Lieu</span>
              <Input
                value={form.details.location}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, location: e.target.value },
                  }))
                }
                placeholder="Ex. Salle Horizon / Visio Teams"
              />
            </label>

            {mode === "plan" ? (
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Message pour le collaborateur
              </span>
              <Textarea
                value={form.details.employee_message}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, employee_message: e.target.value },
                  }))
                }
                placeholder="Ce que vous souhaitez lui préciser avant l'entretien…"
                className="min-h-[96px]"
              />
            </label>
            ) : (
            <>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Ce que dit la RH
              </span>
              <Textarea
                value={form.details.hr_feedback}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, hr_feedback: e.target.value },
                  }))
                }
                placeholder="Points RH, décisions, prochaines étapes…"
                className="min-h-[96px]"
              />
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Ce que dit le collaborateur
              </span>
              <Textarea
                value={form.details.employee_feedback}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, employee_feedback: e.target.value },
                  }))
                }
                placeholder="Points exprimés, besoins, ressenti…"
                className="min-h-[96px]"
              />
            </label>

            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Données à conserver
              </span>
              <Textarea
                value={form.details.stored_data}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, stored_data: e.target.value },
                  }))
                }
                placeholder="Décisions, chiffres, engagements, pièces…"
                className="min-h-[80px]"
              />
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500">
                Synthèse
                <button
                  type="button"
                  disabled={summarizing}
                  onClick={() => {
                    setSummarizing(true);
                    void fetch(
                      `/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/interviews/summarize`,
                      {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          title: form.title,
                          hr_feedback: form.details.hr_feedback,
                          employee_feedback: form.details.employee_feedback,
                          stored_data: form.details.stored_data,
                          extra_notes: form.details.extra_notes,
                        }),
                      },
                    )
                      .then(async (res) => {
                        const json = (await res.json()) as { summary?: string; error?: string };
                        if (!res.ok || !json.summary) throw new Error(json.error ?? "Synthèse impossible");
                        setForm((prev) => ({ ...prev, details: { ...prev.details, summary: json.summary! } }));
                      })
                      .catch((err: unknown) => toast.error(err instanceof Error ? err.message : "Synthèse impossible"))
                      .finally(() => setSummarizing(false));
                  }}
                  className="normal-case tracking-normal text-[#6E5BFF]"
                >
                  {summarizing ? "Génération…" : "Générer avec l'IA"}
                </button>
              </span>
              <Textarea
                value={form.details.summary}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    details: { ...prev.details, summary: e.target.value },
                  }))
                }
                placeholder="La synthèse à faire signer…"
                className="min-h-[96px]"
              />
            </label>
            </>
            )}
          </div>

          {mode === "session" && !savedDocId ? (
            <label className="flex items-start gap-3 rounded-2xl border border-[#E3E0D8] bg-[#F7F7F5] px-4 py-3">
              <input
                type="checkbox"
                checked={requestSignature}
                onChange={(e) => setRequestSignature(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#111111]"
              />
              <span className="text-sm font-medium text-[#111111]">
                Envoyer un lien de signature OTP à {employeeFirstName?.trim() || "le collaborateur"}
              </span>
            </label>
          ) : null}

          <DialogFooter>
            {savedDocId ? (
              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-gray-600">
                  Envoyer une signature de la part du collaborateur pour qu&apos;il confirme la synthèse.
                </p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Plus tard
                  </Button>
                  <Button
                    type="button"
                    className="bg-[#111111] text-white hover:bg-[#111111]"
                    disabled={sendingSignature}
                    onClick={() => {
                      if (isVirtualFollowEmployeeId(employeeId)) {
                        toast.success("Demande enregistrée sur cette fiche démo");
                        setOpen(false);
                        return;
                      }
                      setSendingSignature(true);
                      void fetch(
                        `/api/dashboard/entreprise/employees/${encodeURIComponent(employeeId)}/signature`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ docId: savedDocId }),
                        },
                      )
                        .then(async (res) => {
                          const json = (await res.json()) as { error?: string };
                          if (!res.ok) throw new Error(json.error ?? "Envoi impossible");
                          toast.success("Demande de signature envoyée");
                          setOpen(false);
                        })
                        .catch((e: unknown) => {
                          toast.error(e instanceof Error ? e.message : "Envoi impossible");
                        })
                        .finally(() => setSendingSignature(false));
                    }}
                  >
                    {sendingSignature ? "Envoi…" : "Envoyer la signature"}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Annuler
                </Button>
                <Button
                  type="button"
                  className="bg-[#0f766e] text-white hover:bg-[#0d9488]"
                  disabled={saving}
                  onClick={() => void save()}
                >
                  {saving
                    ? "Enregistrement…"
                    : mode === "plan"
                      ? "Envoyer la convocation"
                      : requestSignature
                        ? "Enregistrer et envoyer la signature OTP"
                        : "Enregistrer le compte rendu"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
