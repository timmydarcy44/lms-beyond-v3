"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LINKS = [
  { href: "/super/revenus", tab: "synthese", label: "Synthèse" },
  { href: "/super/revenus/ca", tab: "ca", label: "CA" },
  { href: "/super/revenus/charges", tab: "charges", label: "Charges" },
  { href: "/super/revenus/plan", tab: "plan", label: "Plan mensuel" },
  { href: "/super/revenus/hypotheses", tab: "hypotheses", label: "Hypothèses" },
  { href: "/super/revenus/ecole", tab: "ecole", label: "École" },
] as const;

export function RevenusShell({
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
  const suffix = (id: string) => {
    const next = new URLSearchParams(search.toString());
    next.set("exerciceId", id);
    const q = next.toString();
    return q ? `?${q}` : "";
  };

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6" style={{ fontVariantNumeric: "tabular-nums" }}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.5px] text-[#EEF0F8]">Revenus</h1>
          <p className="mt-1 text-sm text-[#8F98B8]">Business plan Byound · exercice de septembre à août</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!canEdit ? (
            <span className="rounded-full border border-[#F2CF6B55] bg-[#F2CF6B14] px-3 py-1 text-[12px] font-semibold text-[#F2CF6B]">
              Lecture seule
            </span>
          ) : null}
          <nav className="flex flex-wrap gap-1 rounded-full border border-[#1E2747] bg-[#0D1328] p-1">
            {LINKS.map((link) => {
              const exact =
                link.href === "/super/revenus"
                  ? pathname === "/super/revenus" || pathname === "/super/business-plan"
                  : pathname === link.href || pathname === link.href.replace("/super/revenus", "/super/business-plan");
              return (
                <Link
                  key={link.href}
                  href={`${link.href}${exerciceId ? `?exerciceId=${exerciceId}` : ""}`}
                  className="rounded-full px-3 py-1.5 text-sm font-semibold"
                  style={{ background: exact ? "#fff" : "transparent", color: exact ? "#070C1C" : "#8F98B8" }}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <label className="flex items-center gap-2 rounded-full border border-[#1E2747] bg-[#0D1328] px-3 py-1.5 text-sm text-[#EEF0F8]">
            <span aria-hidden>◷</span>
            <select
              className="bg-transparent outline-none"
              value={exerciceId}
              onChange={(event) => {
                window.location.assign(`${pathname}${suffix(event.target.value)}`);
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
      {children}
    </div>
  );
}
