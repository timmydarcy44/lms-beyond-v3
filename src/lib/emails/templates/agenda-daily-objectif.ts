import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";

export type AgendaDailyObjectifItem = {
  title: string;
  withLabel?: string;
};

export function firstNameForObjectif(input: { firstName?: string | null; fullName?: string | null; email?: string | null }) {
  const first = String(input.firstName ?? "").trim();
  if (first) return first.split(/\s+/)[0] ?? first;
  const full = String(input.fullName ?? "").trim();
  if (full) return full.split(/\s+/)[0] ?? full;
  const local = String(input.email ?? "").split("@")[0] ?? "";
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : "Bonjour";
}

export function getAgendaDailyObjectifEmail(params: {
  firstName: string;
  items: AgendaDailyObjectifItem[];
}): { subject: string; html: string } | null {
  const items = params.items.filter((item) => item.title.trim());
  if (!items.length) return null;
  const first = params.firstName.trim() || "Bonjour";
  const titles = items.map((item) => item.title.trim());
  const subjectLead = `${first}, votre objectif aujourd'hui c'est :`;
  const subject =
    titles.length === 1 ? `${subjectLead} ${titles[0]}` : `${subjectLead} ${titles.join(" · ")}`;
  const list = items
    .map((item) => {
      const extra = item.withLabel?.trim()
        ? `<div style="margin-top:4px;font-size:14px;color:#8A8F98;">${escapeEdgeEmailHtml(item.withLabel.trim())}</div>`
        : "";
      return `<li style="margin:0 0 12px;font-size:18px;line-height:1.35;font-weight:700;letter-spacing:-0.02em;color:#111111;">${escapeEdgeEmailHtml(item.title.trim())}${extra}</li>`;
    })
    .join("");
  return {
    subject: subject.slice(0, 180),
    html: buildEdgeEmailShell({
      title: subjectLead,
      preheader: titles.join(" · "),
      bodyHtml: `<ul style="margin:8px 0 0;padding-left:20px;">${list}</ul>`,
      cta: { label: "Ouvrir l’agenda", href: "https://www.byound.fr/super/agenda" },
      footerNote: "Un mail part seulement les jours où vous avez au moins une mission.",
    }),
  };
}
