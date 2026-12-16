"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  organizationId: string;
  organizationName: string;
  initialLogoUrl: string | null;
  initials: string;
  onNotice?: (message: string | null) => void;
};

function errorMessage(json: { error?: string; details?: string } | null) {
  const code = String(json?.error ?? "");
  if (code === "FILE_TOO_LARGE") return "Le logo dépasse 2 Mo.";
  if (code === "INVALID_FILE_TYPE") return "Formats acceptés : PNG, JPG, WebP, SVG ou GIF.";
  if (code === "FILE_REQUIRED") return "Choisissez un fichier.";
  return json?.details || json?.error || "Envoi impossible";
}

export function AccountLogoEditor({
  organizationId,
  organizationName,
  initialLogoUrl,
  initials,
  onNotice,
}: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(initialLogoUrl);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    onNotice?.(null);
    const local = URL.createObjectURL(file);
    setPreview(local);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/super-admin/organisations/${organizationId}/logo`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json().catch(() => null)) as { error?: string; details?: string; logo_url?: string } | null;
      if (!res.ok) throw new Error(errorMessage(json));
      setPreview(typeof json?.logo_url === "string" ? json.logo_url : local);
      onNotice?.("Logo enregistré.");
      router.refresh();
    } catch (error) {
      setPreview(initialLogoUrl);
      onNotice?.(error instanceof Error ? error.message : "Envoi impossible");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    onNotice?.(null);
    try {
      const form = new FormData();
      form.append("remove", "1");
      const res = await fetch(`/api/super-admin/organisations/${organizationId}/logo`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json().catch(() => null)) as { error?: string; details?: string } | null;
      if (!res.ok) throw new Error(errorMessage(json));
      setPreview(null);
      onNotice?.("Logo retiré.");
      router.refresh();
    } catch (error) {
      onNotice?.(error instanceof Error ? error.message : "Impossible de retirer le logo");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="relative grid h-[72px] w-[72px] place-items-center overflow-hidden rounded-[18px] border border-[#2A3157] bg-white disabled:opacity-60"
        aria-label={preview ? `Modifier le logo de ${organizationName}` : `Ajouter le logo de ${organizationName}`}
        title={preview ? "Changer le logo" : "Ajouter un logo"}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-[62px] w-[62px] object-contain" />
        ) : (
          <span className="grid h-full w-full place-items-center bg-[linear-gradient(135deg,#6E5BFF,#241C3E)] text-xl font-extrabold text-white">
            {initials}
          </span>
        )}
      </button>
      <div className="flex items-center gap-2 text-[11px] font-semibold">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="text-[#C4B8FF] disabled:opacity-50"
        >
          {busy ? "…" : preview ? "Modifier" : "Ajouter"}
        </button>
        {preview ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void remove()}
            className="text-[#9AA3BD] hover:text-[#FF8A9B] disabled:opacity-50"
          >
            Retirer
          </button>
        ) : (
          <span className="font-normal text-[#6C7593]">PNG, JPG · 2 Mo</span>
        )}
      </div>
    </div>
  );
}
