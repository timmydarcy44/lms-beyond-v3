"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, SidePanel, fieldClass } from "./chrome";

export type AccountContactDraft = {
  userId?: string | null;
  employeeId?: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
};

export function AccountContactEditPanel({
  organizationId,
  person,
  onClose,
  onSaved,
}: {
  organizationId: string;
  person: AccountContactDraft;
  onClose: () => void;
  onSaved?: (message: string) => void;
}) {
  const router = useRouter();
  const [firstName, setFirstName] = useState(person.firstName);
  const [lastName, setLastName] = useState(person.lastName);
  const [email, setEmail] = useState(person.email);
  const [phone, setPhone] = useState(person.phone);
  const [jobTitle, setJobTitle] = useState(person.jobTitle);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <SidePanel title="Modifier les coordonnées" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          setMsg(null);
          try {
            const res = await fetch(`/api/super/comptes-clients/${organizationId}/contact`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                userId: person.userId ?? null,
                employeeId: person.employeeId ?? null,
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: email.trim(),
                phone: phone.trim() || null,
                jobTitle: jobTitle.trim() || null,
              }),
            });
            const json = (await res.json()) as { error?: string };
            if (!res.ok) throw new Error(json.error || "Enregistrement impossible");
            onSaved?.("Coordonnées enregistrées.");
            router.refresh();
            onClose();
          } catch (error) {
            setMsg(error instanceof Error ? error.message : "Enregistrement impossible");
          } finally {
            setSaving(false);
          }
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prénom">
            <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className={fieldClass} />
          </Field>
          <Field label="Nom">
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={fieldClass} />
          </Field>
        </div>
        <Field label="E-mail">
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
        </Field>
        <Field label="Téléphone">
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
        </Field>
        <Field label="Poste">
          <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={fieldClass} placeholder="DRH, responsable formation…" />
        </Field>
        {msg ? <p className="text-sm text-[#FF8E8E]">{msg}</p> : null}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0A0F1E] disabled:opacity-50"
        >
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>
    </SidePanel>
  );
}
