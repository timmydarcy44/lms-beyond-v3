"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { startPraticienPreview } from "@/components/control/care/open-praticien-space-button";

const fieldClass =
  "mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#071225] px-3 text-sm text-[#f8fbff] outline-none focus:border-[#635BFF]";

export function AddPraticienDialog({ initialOpen = false }: { initialOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/super/care/praticiens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: String(form.get("firstName") ?? ""),
          lastName: String(form.get("lastName") ?? ""),
          email: String(form.get("email") ?? ""),
          phone: String(form.get("phone") ?? ""),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Création impossible");
      setOpen(false);
      if (result.warning) setNotice(String(result.warning));
      router.refresh();
      if (result.id) {
        await startPraticienPreview(String(result.id), "/super/care/praticiens");
        return;
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Création impossible");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-[#635BFF] px-4 text-sm font-semibold text-white hover:bg-[#554ee6]"
      >
        <Plus className="h-4 w-4" />
        Ajouter un praticien
      </button>
      {notice ? <p className="mt-2 text-sm text-[#C4BAFF]">{notice}</p> : null}
      {open ? (
        <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-[#050d1d]/75 p-4 sm:items-center">
          <form onSubmit={(event) => void submit(event)} className="super-nav-dropdown my-8 w-full max-w-lg rounded-2xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#9AA3BD]">Byound Care</p>
                <h2 className="mt-1 text-xl font-bold text-[#f8fbff]">Nouveau praticien</h2>
                <p className="mt-1 text-sm text-[#9eb0cc]">
                  Il reçoit un email pour créer son mot de passe, puis accède directement à /dashboard/praticien.
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-[#d5e0f2] hover:bg-white/10" aria-label="Fermer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#d5e0f2]">
                Prénom
                <input name="firstName" required className={fieldClass} />
              </label>
              <label className="block text-xs font-semibold text-[#d5e0f2]">
                Nom
                <input name="lastName" required className={fieldClass} />
              </label>
              <label className="block text-xs font-semibold text-[#d5e0f2] sm:col-span-2">
                Email
                <input name="email" type="email" required className={fieldClass} />
              </label>
              <label className="block text-xs font-semibold text-[#d5e0f2] sm:col-span-2">
                Téléphone
                <input name="phone" type="tel" className={fieldClass} />
              </label>
            </div>
            {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-lg px-4 text-sm font-semibold text-[#d5e0f2] hover:bg-white/10">
                Annuler
              </button>
              <button type="submit" disabled={saving} className="h-10 rounded-lg bg-[#635BFF] px-4 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? "Création…" : "Créer et ouvrir l’accès"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
