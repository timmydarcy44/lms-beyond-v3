"use client";

import { useState } from "react";

export function AgendaInviteClient({
  token,
  title,
  whenLabel,
  location,
  guestName,
  message,
  status,
  googleUrl,
}: {
  token: string;
  title: string;
  whenLabel: string;
  location: string;
  guestName: string;
  message: string;
  status: string;
  googleUrl: string;
}) {
  const [state, setState] = useState(status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function respond(action: "accepted" | "declined") {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/agenda/invite/${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = (await response.json().catch(() => ({}))) as { error?: string; status?: string };
    setBusy(false);
    if (!response.ok) {
      setError(json.error || "Réponse impossible");
      return;
    }
    setState(json.status || action);
  }

  return (
    <main className="min-h-screen bg-white px-6 py-16 text-[#111]">
      <div className="mx-auto max-w-[520px]">
        <p className="text-sm font-semibold tracking-wide text-[#8A8F98]">Byound</p>
        <h1 className="mt-8 text-[40px] font-extrabold leading-[1.05] tracking-[-1.4px]">
          {state === "accepted" ? "C’est noté" : state === "declined" ? "Invitation déclinée" : "Vous êtes invité"}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#3A3D45]">
          {guestName ? `${guestName}, ` : ""}
          {title}
        </p>
        <p className="mt-6 text-[13px] text-[#8A8F98]">Quand</p>
        <p className="text-lg font-semibold">{whenLabel}</p>
        <p className="mt-4 text-[13px] text-[#8A8F98]">Où</p>
        <p className="text-lg font-semibold">{location}</p>
        {message ? <p className="mt-6 rounded-2xl bg-[#F4F4F6] p-4 text-base leading-relaxed">{message}</p> : null}
        {error ? <p className="mt-4 text-sm text-[#C45C5C]">{error}</p> : null}
        {state === "pending" ? (
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void respond("accepted")}
              className="rounded-lg bg-[#111] px-5 py-3 text-[15px] font-bold text-white"
            >
              Accepter
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void respond("declined")}
              className="rounded-lg border border-[#ECECEC] px-5 py-3 text-[15px] font-bold text-[#111]"
            >
              Décliner
            </button>
          </div>
        ) : null}
        {state === "accepted" ? (
          <div className="mt-8 space-y-3">
            <p className="text-base text-[#3A3D45]">Ajoutez-le à votre agenda :</p>
            <a href={googleUrl} className="inline-block rounded-lg bg-[#111] px-5 py-3 text-[15px] font-bold text-white">
              Google Agenda
            </a>
            <p className="text-sm text-[#8A8F98]">Sur iPhone, ouvrez le fichier iCal joint au mail d’invitation.</p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
