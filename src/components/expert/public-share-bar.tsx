"use client";

import { useState } from "react";
import { absolutePublicUrl, linkedinShareHref } from "@/lib/expert/public-share-meta";

export function PublicShareBar({ url, label }: { url: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const absolute = absolutePublicUrl(url) || url;

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <p className="mr-1 text-xs font-semibold uppercase tracking-[0.14em] text-white/45">{label}</p>
      <a
        href={linkedinShareHref(absolute)}
        target="_blank"
        rel="noreferrer"
        className="rounded-full bg-[#0A66C2] px-4 py-2 text-sm font-extrabold text-white"
      >
        LinkedIn
      </a>
      <button
        type="button"
        className="rounded-full bg-white/10 px-4 py-2 text-sm font-extrabold text-white"
        onClick={() => {
          void navigator.clipboard.writeText(absolute).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          });
        }}
      >
        {copied ? "Lien copié" : "Copier le lien"}
      </button>
    </div>
  );
}
