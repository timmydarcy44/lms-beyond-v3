"use client";

import { FormEvent } from "react";
import Link from "next/link";
import {
  BUSINESS_TRAINING_ITEMS,
  type BusinessTrainingItem,
} from "@/lib/enterprise/business-training-catalog";
import type { EntrepriseEmployee } from "@/lib/entreprise/overview-types";
import { cn } from "@/lib/utils";

export const SURMESURE_ID = "surmesure";

export const FORMAT_OPTIONS = ["Présentiel", "Distanciel", "Blended", "À définir"] as const;

export type RequestFormState = {
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  participant_ids: string[];
  /** Nombre / noms hors plateforme (optionnel). */
  participants: string;
  preferred_format: string;
  preferred_period: string;
  funding_type: "direct" | "opco";
  preferred_location: string;
  notes: string;
};

export const EMPTY_FORM: RequestFormState = {
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  participant_ids: [],
  participants: "",
  preferred_format: "À définir",
  preferred_period: "",
  funding_type: "direct",
  preferred_location: "Au sein de nos locaux",
  notes: "",
};

export function matchTrainingFromIntent(courseId: string, courseTitle?: string): BusinessTrainingItem | null {
  const byId = BUSINESS_TRAINING_ITEMS.find((item) => item.id === courseId);
  if (byId) return byId;
  const title = (courseTitle ?? "").trim().toLowerCase();
  if (!title) return null;
  return (
    BUSINESS_TRAINING_ITEMS.find((item) => item.title.toLowerCase() === title) ??
    BUSINESS_TRAINING_ITEMS.find(
      (item) =>
        item.title.toLowerCase().includes(title) || title.includes(item.title.toLowerCase()),
    ) ??
    null
  );
}

export function employeeName(employee: EntrepriseEmployee) {
  return (
    [employee.first_name, employee.last_name].filter(Boolean).join(" ").trim() ||
    employee.email ||
    "Collaborateur"
  );
}

export function RequestModal({
  item,
  form,
  employees,
  employeesLoading,
  opcoName,
  onChange,
  onToggleParticipant,
  onClose,
  onSubmit,
  submitting,
  error,
  success,
}: {
  item: BusinessTrainingItem;
  form: RequestFormState;
  employees: EntrepriseEmployee[];
  employeesLoading: boolean;
  opcoName: string | null;
  onChange: (patch: Partial<RequestFormState>) => void;
  onToggleParticipant: (employeeId: string) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  submitting: boolean;
  error: string | null;
  success: boolean;
}) {
  const selectedCount = form.participant_ids.length;
  const allSelected =
    employees.length > 0 && selectedCount === employees.length;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <button
        type="button"
        aria-label="Fermer"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-gray-100 bg-white p-6 shadow-2xl sm:p-8">
        {success ? (
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-500">
              Demande envoyée
            </p>
            <h2 className="mt-3 text-2xl font-bold text-gray-950">Merci, c’est bien reçu</h2>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              Votre demande pour <strong>{item.title}</strong> a été transmise à l’équipe Byound. Nous
              vous recontactons rapidement.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/dashboard/entreprise/formations/suivi"
                className="inline-flex rounded-full bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
              >
                Suivre la demande
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Fermer
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-500">
                  {item.category}
                </p>
                <h2 className="mt-2 text-2xl font-bold text-gray-950">
                  {item.id === SURMESURE_ID
                    ? `Demander « ${item.title} »`
                    : `Demander ${item.title}`}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {item.id === SURMESURE_ID
                    ? "Byound créera la formation Sur-mesure à partir de cette demande"
                    : `${item.duration} · ${item.level} · à partir de ${item.startingPrice}`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-gray-200 px-3 py-1 text-sm text-gray-500 hover:bg-gray-50"
              >
                Fermer
              </button>
            </div>

            <form onSubmit={onSubmit} className="mt-6 grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  <span className="font-semibold text-gray-700">Contact</span>
                  <input
                    required
                    value={form.contact_name}
                    onChange={(e) => onChange({ contact_name: e.target.value })}
                    className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                  />
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span className="font-semibold text-gray-700">Email</span>
                  <input
                    required
                    type="email"
                    value={form.contact_email}
                    onChange={(e) => onChange({ contact_email: e.target.value })}
                    className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                  />
                </label>
              </div>

              <label className="grid gap-1.5 text-sm">
                <span className="font-semibold text-gray-700">
                  Téléphone <span className="font-normal text-gray-400">(optionnel)</span>
                </span>
                <input
                  value={form.contact_phone}
                  onChange={(e) => onChange({ contact_phone: e.target.value })}
                  className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                />
              </label>

              <fieldset className="grid gap-2 rounded-2xl border border-gray-200 bg-gray-50/60 p-4">
                <legend className="px-1 text-sm font-semibold text-gray-700">
                  Participants{" "}
                  <span className="font-normal text-gray-400">(optionnel)</span>
                  {selectedCount > 0 ? (
                    <span className="ml-2 font-normal text-violet-600">
                      {selectedCount} sélectionné{selectedCount > 1 ? "s" : ""}
                    </span>
                  ) : null}
                </legend>

                {employeesLoading ? (
                  <p className="text-sm text-gray-500">Chargement de l’équipe…</p>
                ) : employees.length === 0 ? (
                  <div className="grid gap-2">
                    <p className="text-sm leading-6 text-gray-600">
                      Pas besoin d’inviter vos collaborateurs sur Byound pour un devis. Indiquez
                      le public ci-dessous, ou{" "}
                      <Link
                        href="/dashboard/entreprise/salaries"
                        className="font-semibold text-violet-600 underline-offset-2 hover:underline"
                      >
                        ajoutez-les plus tard
                      </Link>
                      .
                    </p>
                    <input
                      value={form.participants}
                      onChange={(e) => onChange({ participants: e.target.value })}
                      placeholder="ex. 8 commerciaux · équipe RH"
                      className="rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-violet-400"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            participant_ids: allSelected
                              ? []
                              : employees.map((employee) => employee.id),
                          })
                        }
                        className="rounded-full border border-violet-200 bg-white px-3 py-1 text-xs font-semibold text-violet-700 hover:border-violet-400"
                      >
                        {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
                      </button>
                    </div>
                    <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                      {employees.map((employee) => {
                        const checked = form.participant_ids.includes(employee.id);
                        return (
                          <li key={employee.id}>
                            <label
                              className={cn(
                                "flex cursor-pointer items-start gap-3 rounded-2xl border bg-white px-3 py-2.5 transition",
                                checked
                                  ? "border-violet-400 shadow-[0_0_0_1px_rgba(124,58,237,0.15)]"
                                  : "border-gray-200 hover:border-violet-200",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggleParticipant(employee.id)}
                                className="mt-1 h-4 w-4 rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                              />
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold text-gray-900">
                                  {employeeName(employee)}
                                </span>
                                <span className="block truncate text-xs text-gray-500">
                                  {[employee.job_title, employee.email].filter(Boolean).join(" · ") ||
                                    "—"}
                                </span>
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                    <label className="mt-1 grid gap-1.5 text-sm">
                      <span className="text-xs font-medium text-gray-500">
                        Autres participants hors plateforme (optionnel)
                      </span>
                      <input
                        value={form.participants}
                        onChange={(e) => onChange({ participants: e.target.value })}
                        placeholder="ex. 3 managers non encore invités"
                        className="rounded-2xl border border-gray-200 bg-white px-4 py-2.5 outline-none focus:border-violet-400"
                      />
                    </label>
                  </>
                )}
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  <span className="font-semibold text-gray-700">Format souhaité</span>
                  <select
                    value={form.preferred_format}
                    onChange={(e) => onChange({ preferred_format: e.target.value })}
                    className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                  >
                    {FORMAT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span className="font-semibold text-gray-700">
                    Période souhaitée <span className="font-normal text-gray-400">(optionnel)</span>
                  </span>
                  <input
                    value={form.preferred_period}
                    onChange={(e) => onChange({ preferred_period: e.target.value })}
                    placeholder="ex. octobre 2026"
                    className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5 text-sm">
                  <label className="grid gap-1.5">
                    <span className="font-semibold text-gray-700">Financement</span>
                    <select
                      value={form.funding_type}
                      onChange={(e) =>
                        onChange({ funding_type: e.target.value as "direct" | "opco" })
                      }
                      className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                    >
                      <option value="direct">Fonds propres</option>
                      <option value="opco">Prise en charge OPCO</option>
                    </select>
                  </label>
                  {form.funding_type === "opco" ? (
                    <p className="rounded-2xl border border-violet-100 bg-violet-50 px-3 py-2 text-xs leading-5 text-violet-800">
                      {opcoName
                        ? <>OPCO détecté pour votre entreprise : <strong>{opcoName}</strong></>
                        : "L’OPCO sera détecté automatiquement via votre SIRET (Mon compte) et reporté sur le devis."}
                    </p>
                  ) : null}
                </div>
                <label className="grid gap-1.5 text-sm">
                  <span className="font-semibold text-gray-700">Lieu souhaité</span>
                  <select
                    value={form.preferred_location}
                    onChange={(e) => onChange({ preferred_location: e.target.value })}
                    className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                  >
                    <option value="Au sein de nos locaux">Au sein de nos locaux</option>
                    <option value="Au sein de vos locaux (Byound)">
                      Au sein de vos locaux (Byound)
                    </option>
                    <option value="Distanciel (e-learning asynchrone)">
                      Distanciel (e-learning asynchrone)
                    </option>
                    <option value="Autre">Autre (à préciser)</option>
                  </select>
                </label>
              </div>

              <label className="grid gap-1.5 text-sm">
                <span className="font-semibold text-gray-700">
                  Précisions pour Byound <span className="font-normal text-gray-400">(optionnel)</span>
                </span>
                <textarea
                  rows={4}
                  value={form.notes}
                  onChange={(e) => onChange({ notes: e.target.value })}
                  placeholder="Objectifs, public concerné, contraintes…"
                  className="rounded-2xl border border-gray-200 px-4 py-2.5 outline-none focus:border-violet-400"
                />
              </label>

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
              >
                {submitting ? "Envoi…" : "Envoyer la demande"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
