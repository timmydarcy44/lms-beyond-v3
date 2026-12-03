"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LINKS = [
  { href: "/super/business-plan", label: "Synthèse" },
  { href: "/super/business-plan/plan", label: "Plan mensuel" },
  { href: "/super/business-plan/hypotheses", label: "Hypothèses" },
  { href: "/super/business-plan/ecole", label: "École" },
];

export function BpShell({
  children,
  exercices,
  exerciceId,
  canEdit,
}: {
  children: React.ReactNode;
  exercices: Array<{ id: string; label: string }>;
  exerciceId: string;
  canEdit: boolean;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const qs = (id: string) => {
    const next = new URLSearchParams(search.toString());
    next.set("exerciceId", id);
    return `?${next.toString()}`;
  };

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.5px] text-[#EEF0F8]">Revenus</h1>
          <p className="mt-1 text-sm text-[#8F98B8]">Business plan Byound — exercice septembre → août</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!canEdit ? (
            <span className="rounded-full border border-[#F2CF6B55] bg-[#F2CF6B14] px-3 py-1 text-[12px] font-semibold text-[#F2CF6B]">
              Lecture seule
            </span>
          ) : null}
          <label className="text-sm text-[#8F98B8]">
            Exercice
            <select
              className="ml-2 rounded-full border border-[#1E2747] bg-[#0D1328] px-3 py-1.5 text-sm text-[#EEF0F8]"
              value={exerciceId}
              onChange={(event) => {
                window.location.search = qs(event.target.value);
              }}
            >
              {exercices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <nav className="flex flex-wrap gap-1 rounded-full border border-[#1E2747] bg-[#0D1328] p-1">
        {LINKS.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={`${link.href}${exerciceId ? `?exerciceId=${exerciceId}` : ""}`}
              className="rounded-full px-3 py-1.5 text-sm font-semibold"
              style={{ background: active ? "#fff" : "transparent", color: active ? "#070C1C" : "#8F98B8" }}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
