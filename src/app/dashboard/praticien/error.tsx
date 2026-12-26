"use client";

import { useEffect } from "react";
import Link from "next/link";
import { praticienPaths } from "@/lib/care/dashboard-paths";

export default function PraticienError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[praticien/error]", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 py-16 text-center text-white">
      <h1 className="text-xl font-semibold">Chargement interrompu</h1>
      <p className="max-w-md text-sm text-white/65">L’espace praticien n’a pas pu s’afficher. Réessayez.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
        >
          Réessayer
        </button>
        <Link href={praticienPaths.home} className="rounded-full border border-white/40 px-5 py-2 text-sm font-semibold">
          Accueil praticien
        </Link>
      </div>
    </div>
  );
}
