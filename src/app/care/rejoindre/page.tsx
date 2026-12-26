"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CarePatientAuth } from "@/components/care/care-patient-auth";

export default function CareRejoindrePage() {
  return (
    <Suspense fallback={<main className="px-4 py-16 text-sm">Chargement…</main>}>
      <CareRejoindreInner />
    </Suspense>
  );
}

function CareRejoindreInner() {
  const params = useSearchParams();
  const token = params.get("token")?.trim() ?? "";
  const [identity, setIdentity] = useState({ email: "", firstName: "", lastName: "" });
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Lien incomplet.");
      return;
    }
    void fetch(`/api/care/space-invite?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Lien invalide.");
        setIdentity({
          email: String(json.email ?? ""),
          firstName: String(json.firstName ?? ""),
          lastName: String(json.lastName ?? ""),
        });
        setReady(true);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Lien invalide."));
  }, [token]);

  return (
    <main className="mx-auto max-w-lg px-4 py-16 text-[#2A1D24]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D99AA8]">Byound Care</p>
      <h1 className="mt-2 text-3xl font-extrabold">Votre espace patient</h1>
      {error ? <p className="mt-6 text-sm">{error}</p> : null}
      {ready ? (
        <div className="mt-8">
          <CarePatientAuth
            identity={identity}
            onIdentity={(next) => {
              setIdentity(next);
              void fetch("/api/care/space-invite", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token }),
              });
            }}
          />
        </div>
      ) : !error ? (
        <p className="mt-6 text-sm">Vérification du lien…</p>
      ) : null}
    </main>
  );
}
