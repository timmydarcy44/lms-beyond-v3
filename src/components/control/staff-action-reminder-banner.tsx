"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type ReminderItem = {
  sourceId: string;
  title: string;
  company: string;
  dueDate: string;
  href: string;
};

type Payload = {
  today: ReminderItem[];
  tomorrow: ReminderItem[];
};

export function StaffActionReminderBanner() {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/super/control/action-reminders", { cache: "no-store" });
        if (!response.ok) return;
        const json = (await response.json()) as Payload;
        setPayload(json);
      } catch {
        setPayload({ today: [], tomorrow: [] });
      }
    })();
  }, []);

  if (hidden || !payload) return null;
  const today = payload.today ?? [];
  const tomorrow = payload.tomorrow ?? [];
  if (today.length === 0 && tomorrow.length === 0) return null;

  const lead =
    today.length > 0
      ? `${today.length} action${today.length > 1 ? "s" : ""} aujourd’hui`
      : `${tomorrow.length} action${tomorrow.length > 1 ? "s" : ""} demain`;
  const items = [...today, ...tomorrow].slice(0, 3);

  return (
    <div className="border-b border-[#26304F] bg-[#151A33] px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{lead}</p>
          <ul className="mt-1 space-y-0.5 text-[13px] text-[#C9D2E8]">
            {items.map((item) => (
              <li key={`${item.sourceId}-${item.dueDate}`} className="truncate">
                <Link href={item.href} className="hover:text-white">
                  {item.title}
                  {item.company ? ` · ${item.company}` : ""}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/super" className="rounded-full bg-[#6E5BFF] px-3 py-1.5 text-sm font-semibold text-white">
            Voir les actions
          </Link>
          <button
            type="button"
            className="rounded-full border border-[#26304F] px-3 py-1.5 text-sm text-[#9AA3BD]"
            onClick={() => setHidden(true)}
          >
            Masquer
          </button>
        </div>
      </div>
    </div>
  );
}
