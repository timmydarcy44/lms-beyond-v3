"use client";

import { presentOrgActivityFeed, type OrgActivityRow } from "@/lib/control/org-activity-label";

const KIND = {
  byound: { label: "Byound", bg: "#2A2270", fg: "#C4B8FF", line: "#6E5BFF" },
  client: { label: "Client", bg: "#163228", fg: "#6BE39B", line: "#5EDCC3" },
  system: { label: "Système", bg: "#1A2340", fg: "#9AA3BD", line: "#6C7593" },
} as const;

function clock(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function dayHeading(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const label = date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function dayKey(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });
}

export function AccountActivityTimeline({
  items,
  accountName,
  limit,
}: {
  items: OrgActivityRow[];
  accountName: string;
  limit?: number;
}) {
  const feed = presentOrgActivityFeed(items, accountName).slice(0, limit ?? 80);
  if (!feed.length) {
    return <p className="mt-3 text-sm text-[#9AA3BD]">Aucune activité pour l’instant.</p>;
  }

  const groups: Array<{ day: string; heading: string; rows: typeof feed }> = [];
  for (const entry of feed) {
    const key = dayKey(entry.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.day === key) last.rows.push(entry);
    else groups.push({ day: key, heading: dayHeading(entry.createdAt), rows: [entry] });
  }

  return (
    <div className="mt-4 space-y-6">
      {groups.map((group) => (
        <section key={group.day}>
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#8A93AE]">{group.heading}</p>
          <ol className="relative mt-3 space-y-3 border-l border-[#26304F] pl-4">
            {group.rows.map((entry) => {
              const tone = KIND[entry.kind];
              const time = entry.endedAt
                ? `${clock(entry.createdAt)} – ${clock(entry.endedAt)}`
                : clock(entry.createdAt);
              return (
                <li key={entry.id} className="relative">
                  <span
                    className="absolute -left-[21px] top-3 h-2.5 w-2.5 rounded-full"
                    style={{ background: tone.line }}
                  />
                  <div className="rounded-2xl border border-[#26304F] bg-[#0B1122] px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                        style={{ background: tone.bg, color: tone.fg }}
                      >
                        {entry.actorLabel}
                      </span>
                      <span className="text-[11px] font-semibold text-[#6C7593]">{time}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold leading-snug text-[#F2F4FA]">{entry.label}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
