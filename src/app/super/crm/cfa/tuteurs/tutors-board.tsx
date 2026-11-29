"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { PageTitle, TestToggle } from "@/components/control/cfa-board-chrome";
import { EmptyState } from "@/components/control/chrome";

type TutorRow = {
  id: string;
  name: string;
  missingName: boolean;
  email: string;
  jobTitle: string | null;
  companyName: string;
  apprenticeCount: number;
  isTest: boolean;
};

export function TutorsBoard() {
  const router = useRouter();
  const [tutors, setTutors] = useState<TutorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTests, setShowTests] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    void fetch("/api/super-admin/crm/cfa/tutors", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => setTutors(Array.isArray(json.tutors) ? json.tutors : []))
      .finally(() => setLoading(false));
  }, []);

  const tests = tutors.filter((row) => row.isTest);
  const visible = useMemo(() => {
    const base = showTests ? tutors : tutors.filter((row) => !row.isTest);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.companyName.toLowerCase().includes(q),
    );
  }, [tutors, showTests, query]);

  return (
    <div className="mx-auto max-w-[1240px] space-y-5 px-6 py-8 text-[#F2F4FA]">
      <PageTitle
        title="Tuteurs"
        subtitle={`${(showTests ? tutors : tutors.filter((row) => !row.isTest)).length} maître${tutors.length > 1 ? "s" : ""} d’apprentissage`}
        actions={<TestToggle checked={showTests} count={tests.length} onChange={setShowTests} />}
      />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Rechercher un tuteur, une entreprise…"
        className="h-9 w-full max-w-md rounded-full border border-[#26304F] bg-[#0B1122] px-4 text-sm text-[#EEF1F8] outline-none"
      />
      {loading ? <div className="h-28 animate-pulse rounded-[26px] bg-[#111831]" /> : null}
      {!loading && visible.length === 0 ? (
        <EmptyState title={tutors.length === 0 ? "Aucun tuteur pour l’instant" : "Aucun résultat"} />
      ) : (
        <div className="overflow-hidden rounded-[24px] border border-[#1A2340] bg-[#111831]">
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_90px] gap-3 px-[22px] py-3 text-[12.5px] font-extrabold text-[#6C7593]">
            <span>Tuteur</span>
            <span>Entreprise</span>
            <span>Alternants</span>
          </div>
          {visible.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => router.push(`/super/crm/cfa/tuteurs/${row.id}`)}
              className="grid w-full grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_90px] items-center gap-3 border-t border-[#1A2340] px-[22px] py-[16px] text-left hover:bg-[#1A2340]"
            >
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-extrabold">{row.name}</span>
                <span className="block truncate text-xs text-[#9AA3BD]">
                  {row.jobTitle || "Maître d’apprentissage"}
                  {row.missingName ? " · Nom manquant" : ` · ${row.email}`}
                </span>
              </span>
              <span className="truncate text-sm text-[#C9D2E8]">{row.companyName || "—"}</span>
              <span className="text-sm font-semibold text-[#5EDCC3]">{row.apprenticeCount}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
