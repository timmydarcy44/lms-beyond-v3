"use client";

import { useState } from "react";
import { toast } from "sonner";

export function ExpertFileUpload({
  folder,
  accept = "image/jpeg,image/png,image/webp",
  label,
  onUploaded,
}: {
  folder: string;
  accept?: string;
  label: string;
  onUploaded: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);

  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#A9AEFF]">
      <input
        type="file"
        accept={accept}
        className="hidden"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setBusy(true);
          const body = new FormData();
          body.append("file", file);
          body.append("folder", folder);
          void fetch("/api/upload", { method: "POST", body })
            .then(async (res) => {
              const json = await res.json().catch(() => ({}));
              if (!res.ok) throw new Error(json.error || "Envoi impossible.");
              onUploaded(String(json.url ?? ""));
            })
            .catch((error) => toast.error(error instanceof Error ? error.message : "Envoi impossible."))
            .finally(() => setBusy(false));
        }}
      />
      {busy ? "Envoi…" : label}
    </label>
  );
}
