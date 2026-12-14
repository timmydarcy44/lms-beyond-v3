"use client";

import { useEffect } from "react";
import { readStoredNeuroMode, syncNeuroHtml } from "@/lib/ui/page-enter";

export function NeuroDocumentFlag() {
  useEffect(() => {
    syncNeuroHtml(readStoredNeuroMode() || document.body.classList.contains("dyslexia-mode"));

    const onStorage = (event: StorageEvent) => {
      if (event.key === "beyond_neuro_mode" || event.key === "dyslexiaMode") {
        syncNeuroHtml(readStoredNeuroMode());
      }
    };
    window.addEventListener("storage", onStorage);

    const body = document.body;
    const observer = new MutationObserver(() => {
      syncNeuroHtml(readStoredNeuroMode() || body.classList.contains("dyslexia-mode"));
    });
    observer.observe(body, { attributes: true, attributeFilter: ["class"] });

    return () => {
      window.removeEventListener("storage", onStorage);
      observer.disconnect();
    };
  }, []);

  return null;
}
