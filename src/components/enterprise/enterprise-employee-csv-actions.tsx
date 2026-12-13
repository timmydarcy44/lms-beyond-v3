"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Upload, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { CollaboratorInviteSuccessOverlay } from "@/components/enterprise/collaborator-invite-success-overlay";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import type { EntrepriseEmployee } from "@/hooks/use-entreprise-overview";
import {
  orgHasSaasAccess,
  SAAS_TRIAL_COLLABORATOR_LIMIT,
  SAAS_TRIAL_LIMIT_MESSAGE,
} from "@/lib/entreprise/saas-access";

type Props = {
  organisationId: string | null;
  employees: EntrepriseEmployee[];
  organisationName?: string;
  onSuccess: () => void;
  departments?: string[];
  /** Ouvre le modal d'ajout dès le montage (ex. ?invite=1). */
  autoOpenAdd?: boolean;
  /** Incrémenter pour ouvrir le modal d'ajout depuis l'extérieur. */
  openAddSignal?: number;
  /** Pilules du header Mes équipes. */
  neo?: boolean;
};

export function exportEmployeesCsv(employees: EntrepriseEmployee[], organisationName?: string) {
  if (!employees.length) {
    toast.error("Aucun collaborateur à exporter");
    return;
  }
  const header = "Nom,Prénom,Email,Département,Métier,Date d'ajout,Statut diagnostic,Score IDMC";
  const rows = employees.map((e) => {
    const diag = e.diagnostic_done ? "Complété" : "En attente";
    const score = e.idmc_score != null ? String(Math.round(e.idmc_score)) : "";
    const date = e.created_at ? new Date(e.created_at).toLocaleDateString("fr-FR") : "";
    return [e.last_name ?? "", e.first_name ?? "", e.email ?? "", e.department ?? "", e.job_title ?? "", date, diag, score]
      .map((c) => `"${String(c).replace(/"/g, '""')}"`)
      .join(",");
  });
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `collaborateurs-${organisationName || "entreprise"}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success("Export CSV téléchargé");
}

export function EnterpriseEmployeeCsvActions({
  organisationId,
  employees,
  organisationName,
  onSuccess,
  departments = [],
  autoOpenAdd = false,
  openAddSignal = 0,
  neo = false,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<{
    sample: Array<{ first_name: string; last_name: string; email: string | null }>;
    stats: { total: number };
  } | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [inviteSuccessOpen, setInviteSuccessOpen] = useState(false);
  const [invitedCollaboratorName, setInvitedCollaboratorName] = useState("");
  const [lastInviteSent, setLastInviteSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addForm, setAddForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    department: "",
    metier: "",
  });
  const [metiers, setMetiers] = useState<{ id: string; title: string }[]>([]);
  const overview = useOptionalEnterpriseOverviewContext();
  const org = overview?.data?.organisation;
  const saasLocked =
    Boolean(overview?.data) &&
    !orgHasSaasAccess({
      saas_access: org?.saas_access,
      edge_offer: org?.edge_offer,
      created_at: org?.created_at,
      super_admin_preview: overview?.data?.super_admin_preview,
      features: org?.saas_features,
    });
  const trialUsed = employees.length;
  const atTrialLimit = saasLocked && trialUsed >= SAAS_TRIAL_COLLABORATOR_LIMIT;

  useEffect(() => {
    if (autoOpenAdd) setShowAddModal(true);
  }, [autoOpenAdd]);

  useEffect(() => {
    if (openAddSignal > 0) setShowAddModal(true);
  }, [openAddSignal]);

  useEffect(() => {
    if (!showAddModal) return;
    let cancelled = false;
    void fetch("/api/dashboard/entreprise/metiers")
      .then((res) => res.json())
      .then((json: { roles?: { id: string; title: string }[] }) => {
        if (!cancelled) setMetiers(json.roles ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [showAddModal]);

  const deptOptions = [
    ...new Set([...departments, addForm.department].filter(Boolean) as string[]),
  ].sort();

  const requireOrg = () => {
    if (!organisationId) {
      toast.error("Organisation non configurée — complétez l'onboarding avant d'importer.");
      return false;
    }
    return true;
  };

  const handleImportFile = async (file: File) => {
    if (saasLocked) {
      toast.error(SAAS_TRIAL_LIMIT_MESSAGE);
      return;
    }
    if (!requireOrg()) return;
    setPendingFile(file);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("organisation_id", organisationId!);
    fd.append("preview", "1");
    try {
      const res = await fetch("/api/onboarding/import-csv", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Aperçu impossible");
      setImportPreview({ sample: json.sample ?? [], stats: json.stats ?? { total: 0 } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
      setPendingFile(null);
    }
  };

  const confirmImport = async () => {
    if (!pendingFile || !organisationId) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("file", pendingFile);
      fd.append("organisation_id", organisationId);
      const res = await fetch("/api/onboarding/import-csv", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Import impossible");

      const inviteRes = await fetch("/api/onboarding/invite-collaborators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisation_id: organisationId }),
      });
      const inviteJson = await inviteRes.json();
      const invited = inviteRes.ok ? Number(inviteJson.sent ?? 0) : 0;
      const imported = Number(json.employes_importes ?? 0);

      toast.success(
        `${imported} collaborateurs importés${invited > 0 ? `, ${invited} invitations envoyées` : ""}`,
      );
      setImportPreview(null);
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      onSuccess();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddEmployee = async () => {
    if (atTrialLimit) {
      toast.error(SAAS_TRIAL_LIMIT_MESSAGE);
      return;
    }
    if (!requireOrg()) return;
    setSubmitting(true);
    try {
      const metierTitle = addForm.metier.trim() || null;
      const res = await fetch("/api/dashboard/entreprise/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: addForm.first_name,
          last_name: addForm.last_name,
          email: addForm.email,
          department: addForm.department,
          metier: metierTitle,
          job_title: metierTitle,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur");
      const displayName = [addForm.first_name, addForm.last_name].filter(Boolean).join(" ").trim();
      setShowAddModal(false);
      setAddForm({
        first_name: "",
        last_name: "",
        email: "",
        department: "",
        metier: "",
      });
      onSuccess();
      setInvitedCollaboratorName(displayName);
      setLastInviteSent(Boolean(json.invite_sent));
      setInviteSuccessOpen(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {saasLocked ? null : (
        <label
          className={
            neo
              ? `inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[#E3E0D8] bg-white px-4 text-[14px] font-semibold text-[#07080B] ${!organisationId ? "pointer-events-none opacity-50" : ""}`
              : `flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 ${!organisationId ? "pointer-events-none opacity-50" : ""}`
          }
        >
          <Upload size={15} />
          {neo ? "Importer" : "Importer CSV"}
          <input
            id="entreprise-csv-import"
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            disabled={!organisationId}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
            }}
          />
        </label>
        )}
        <button
          type="button"
          onClick={() => exportEmployeesCsv(employees, organisationName)}
          className={
            neo
              ? "inline-flex h-11 items-center gap-2 rounded-full border border-[#E3E0D8] bg-white px-4 text-[14px] font-semibold text-[#07080B]"
              : "flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          }
        >
          <Download size={15} />
          {neo ? "Exporter" : "Exporter CSV"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (atTrialLimit) {
              toast.error(SAAS_TRIAL_LIMIT_MESSAGE);
              return;
            }
            organisationId ? setShowAddModal(true) : requireOrg();
          }}
          className={
            neo
              ? "inline-flex h-11 items-center gap-2 rounded-full bg-[#07080B] px-4 text-[14px] font-semibold text-white"
              : "flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
          }
        >
          <UserPlus size={15} />
          {neo ? "Ajouter un collaborateur" : "Ajouter"}
        </button>
      </div>

      {importPreview ? (
        <div className="mt-4 rounded-2xl border border-violet-200 bg-violet-50/50 p-5">
          <p className="font-semibold text-gray-900">Aperçu import — {importPreview.stats.total} lignes</p>
          <div className="mt-3 overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-[13px] font-semibold text-[#6B6F7A]">
                  <th className="px-3 py-2">Prénom</th>
                  <th className="px-3 py-2">Nom</th>
                  <th className="px-3 py-2">Email</th>
                </tr>
              </thead>
              <tbody>
                {importPreview.sample.slice(0, 5).map((row, i) => (
                  <tr key={i} className="border-b border-gray-50">
                    <td className="px-3 py-2">{row.first_name}</td>
                    <td className="px-3 py-2">{row.last_name}</td>
                    <td className="px-3 py-2">{row.email ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setImportPreview(null);
                setPendingFile(null);
              }}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void confirmImport()}
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
            >
              Confirmer l&apos;import
            </button>
          </div>
        </div>
      ) : null}

      {showAddModal ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {saasLocked ? "Inviter un collègue (RH ou Manager)" : "Ajouter un collaborateur"}
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500">Prénom *</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                    value={addForm.first_name}
                    onChange={(e) => setAddForm((f) => ({ ...f, first_name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500">Nom *</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                    value={addForm.last_name}
                    onChange={(e) => setAddForm((f) => ({ ...f, last_name: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Email *</label>
                <input
                  type="email"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  value={addForm.email}
                  onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Département</label>
                <input
                  list="dept-list"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  value={addForm.department}
                  onChange={(e) => setAddForm((f) => ({ ...f, department: e.target.value }))}
                />
                <datalist id="dept-list">
                  {deptOptions.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Métier</label>
                <select
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                  value={addForm.metier}
                  onChange={(e) => setAddForm((f) => ({ ...f, metier: e.target.value }))}
                >
                  <option value="">Choisir un métier</option>
                  {metiers.map((role) => (
                    <option key={role.id} value={role.title}>
                      {role.title}
                    </option>
                  ))}
                </select>
                {metiers.length === 0 ? (
                  <p className="mt-1 text-xs text-gray-500">
                    Créez d’abord un métier dans la section Métiers.
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50/80 px-4 py-3 text-xs text-violet-900">
              <p>✉️ Un email d&apos;invitation sera envoyé automatiquement à</p>
              <p className="mt-1 font-semibold">{addForm.email || "l'adresse saisie"}</p>
              <p className="mt-2 text-violet-700">
                {saasLocked
                  ? `Lien pour passer les tests · ${trialUsed} / ${SAAS_TRIAL_COLLABORATOR_LIMIT} collègues`
                  : "→ Création automatique de son espace salarié"}
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleAddEmployee()}
                className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
              >
                Ajouter et inviter →
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <CollaboratorInviteSuccessOverlay
        open={inviteSuccessOpen}
        collaboratorName={invitedCollaboratorName}
        inviteSent={lastInviteSent}
        onClose={() => setInviteSuccessOpen(false)}
      />
    </>
  );
}
