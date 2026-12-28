"use client";

import { useState } from "react";

export async function startPraticienPreview(
  expertId: string,
  returnTo = "/super/care/praticiens",
  href = "/dashboard/praticien/agenda",
) {
  const response = await fetch("/api/super/praticien-preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expertId, returnTo, href }),
  });
  const json = (await response.json()) as { error?: string; href?: string };
  if (!response.ok) throw new Error(json.error || "Ouverture impossible");
  window.location.href = json.href || "/dashboard/praticien";
}

export function OpenPraticienSpaceButton({
  expertId,
  returnTo = "/super/care/praticiens",
  href = "/dashboard/praticien/agenda",
  label = "Agenda",
}: {
  expertId: string;
  returnTo?: string;
  href?: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        disabled={busy}
        className="rounded-full border border-[#6E5BFF] px-3 py-1.5 text-xs font-semibold text-[#C4BAFF] hover:bg-[#6E5BFF22] disabled:opacity-50"
        onClick={async (event) => {
          event.stopPropagation();
          setBusy(true);
          setError("");
          try {
            await startPraticienPreview(expertId, returnTo, href);
          } catch (openError) {
            setError(openError instanceof Error ? openError.message : "Ouverture impossible");
            setBusy(false);
          }
        }}
      >
        {busy ? "Ouverture…" : label}
      </button>
      {error ? <span className="mt-1 max-w-[220px] text-right text-[11px] text-[#FF8A9B]">{error}</span> : null}
    </span>
  );
}
