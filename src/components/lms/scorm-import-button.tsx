"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function ScormImportButton({
  publisher,
  className,
  label = "Importer un SCORM",
}: {
  publisher?: "byound";
  className?: string;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      if (publisher === "byound") form.set("publisher", "byound");
      const res = await fetch("/api/lms/scorm/import", { method: "POST", body: form });
      const json = (await res.json()) as { courseId?: string; title?: string; error?: string };
      if (!res.ok || !json.courseId) throw new Error(json.error ?? "Import impossible");
      toast.success(`« ${json.title} » importée. Vous pouvez retoucher sections et chapitres dans le builder.`);
      if (publisher === "byound") router.push(`/super/lms/formations/${json.courseId}`);
      else router.push(`/dashboard/entreprise/formations/creer?courseId=${json.courseId}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import SCORM impossible");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        onChange={(event) => void onFile(event.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={className}
      >
        {busy ? "Import…" : label}
      </button>
    </>
  );
}
