"use client";

import { useEffect, useState } from "react";

export function SuperPulseToggle({ orgId }: { orgId: string }) {
  const [enabled, setEnabled] = useState(false);
  const [cse, setCse] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetch(`/api/super/organisations/${orgId}/pulse`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { settings?: { enabled?: boolean; cse_confirmed?: boolean } } | null) => {
        setEnabled(Boolean(json?.settings?.enabled));
        setCse(Boolean(json?.settings?.cse_confirmed));
      })
      .catch(() => undefined);
  }, [orgId]);

  return (
    <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-5">
      <h2 className="text-lg font-extrabold">Pulse</h2>
      <p className="mt-1 text-sm text-[#8A93AE]">
        Baromètre anonyme du climat. Aucun e-mail salarié tant que l’entreprise n’a pas confirmé l’information du CSE.
      </p>
      <label className="mt-4 flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          disabled={saving}
          onChange={(event) => {
            const next = event.target.checked;
            setSaving(true);
            void fetch(`/api/super/organisations/${orgId}/pulse`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ enabled: next }),
            })
              .then((res) => res.json())
              .then((json: { enabled?: boolean; cseConfirmed?: boolean }) => {
                setEnabled(Boolean(json.enabled));
                setCse(Boolean(json.cseConfirmed));
              })
              .finally(() => setSaving(false));
          }}
        />
        Activer Pulse
      </label>
      <p className="mt-2 text-xs text-[#8A93AE]">{cse ? "CSE confirmé par l’entreprise." : "CSE non confirmé — aucun envoi, aucune carte salarié."}</p>
    </section>
  );
}
