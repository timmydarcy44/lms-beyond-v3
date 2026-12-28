"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PraticienPreviewBanner({
  targetName,
  returnHref = "/super/care/praticiens",
}: {
  targetName: string;
  returnHref?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <div className="sticky top-0 z-[80] bg-[#6E5BFF] px-4 py-2.5 text-sm text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <p>
          Vous voyez l’espace de <span className="font-semibold">{targetName}</span> en tant que Byound — prestations,
          factures, agenda et clients inclus.
        </p>
        <button
          type="button"
          disabled={busy}
          className="rounded-full border border-white/40 px-3 py-1 text-xs font-semibold disabled:opacity-50"
          onClick={async () => {
            setBusy(true);
            try {
              await fetch("/api/super/praticien-preview/end", { method: "POST" });
              router.push(returnHref);
              router.refresh();
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Fermeture…" : "Quitter l’espace"}
        </button>
      </div>
    </div>
  );
}
