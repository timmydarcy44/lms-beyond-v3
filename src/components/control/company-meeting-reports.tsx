"use client";

import { useEffect, useState } from "react";

type Report = {
  id: string;
  eventId: string;
  title: string;
  startsAt: string;
  body: string;
};

function formatWhen(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function CompanyMeetingReports({ companyId }: { companyId: string }) {
  const [items, setItems] = useState<Report[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/super/entreprises/${encodeURIComponent(companyId)}/meeting-reports`)
      .then((response) => (response.ok ? response.json() : { reports: [] }))
      .then((json: { reports?: Report[] }) => {
        if (!cancelled) setItems(json.reports ?? []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  if (!items.length) return null;

  return (
    <section className="rounded-[24px] border border-[#1A2340] bg-[#15182A] p-5">
      <h2 className="font-extrabold text-white">Comptes rendus</h2>
      <p className="mt-1 text-[12px] text-[#9AA3BD]">Depuis l’agenda.</p>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="rounded-2xl bg-[#0B1122] px-3 py-3 text-sm text-[#F2F4FA]">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9AA3BD]">
              {item.title}
              {item.startsAt ? ` · ${formatWhen(item.startsAt)}` : ""}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-white">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
