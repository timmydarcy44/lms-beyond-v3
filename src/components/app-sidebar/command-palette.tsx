"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { browserAuthHeaders } from "@/lib/auth/browser-auth-headers";
import type { CommandAction, CommandHit, CommandPaletteGroupId } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

const GROUP_LABEL: Record<CommandPaletteGroupId, string> = {
  salaries: "Salariés",
  offres: "Offres",
  formations: "Formations",
  documents: "Documents",
  entreprises: "Entreprises",
  personnes: "Personnes",
  pages: "Pages",
  actions: "Actions",
};

const ORDER_ENTREPRISE: CommandPaletteGroupId[] = ["salaries", "offres", "formations", "documents"];
const ORDER_SUPER: CommandPaletteGroupId[] = ["entreprises", "personnes", "formations", "pages", "actions"];

export function CommandPalette({
  open,
  onClose,
  space,
  pages = [],
  actions = [],
  placeholder,
}: {
  open: boolean;
  onClose: () => void;
  space: string;
  pages?: CommandHit[];
  actions?: CommandAction[];
  placeholder?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CommandHit[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const superSpace = space === "super";
  const order = superSpace ? ORDER_SUPER : ORDER_ENTREPRISE;

  useEffect(() => {
    if (!open) {
      setQuery("");
      setHits([]);
      setActive(0);
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const timer = window.setTimeout(() => {
      setLoading(true);
      void (async () => {
        try {
          const headers = await browserAuthHeaders();
          const res = await fetch(`/api/nav-search?space=${encodeURIComponent(space)}&q=${encodeURIComponent(q)}`, {
            credentials: "include",
            headers,
          });
          const json = (await res.json()) as { hits?: CommandHit[] };
          setHits(json.hits ?? []);
          setActive(0);
        } catch {
          setHits([]);
        } finally {
          setLoading(false);
        }
      })();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, query, space]);

  const localHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pageHits =
      q.length >= 1
        ? pages.filter((page) => page.label.toLowerCase().includes(q)).slice(0, 8)
        : [];
    const firstOrg = hits.find((hit) => hit.group === "entreprises");
    const actionHits: CommandHit[] = [];
    if (superSpace) {
      const wantsRdv = !q || /rdv|rendez/.test(q);
      const rdvLabel = firstOrg
        ? `Créer un rendez-vous avec ${firstOrg.label}`
        : "Créer un rendez-vous";
      const rdvHref = firstOrg
        ? `/super/agenda?org=${encodeURIComponent(firstOrg.id.replace(/^org-|^company-|^cfa-/, ""))}`
        : "/super/agenda";
      if (wantsRdv) {
          actionHits.push({
            id: "action-rdv",
            group: "actions",
            label: rdvLabel,
            href: rdvHref,
            shortcut: "⌘R",
          });
      }
      if (!q || "proposition".includes(q) || "sur-mesure".includes(q) || q.includes("prop")) {
        actionHits.push({
          id: "action-prop",
          group: "actions",
          label: "Nouvelle proposition sur-mesure",
          href: firstOrg
            ? `/super/organisations/${firstOrg.id.replace(/^org-|^company-|^cfa-/, "")}/surmesure/new`
            : "/super/crm/pipeline?creer=1",
          shortcut: "⌘N",
        });
      }
      for (const action of actions) {
        if (q && !action.label.toLowerCase().includes(q)) continue;
        if (actionHits.some((hit) => hit.id === action.id)) continue;
        actionHits.push({
          id: action.id,
          group: "actions",
          label: action.label,
          href: action.href,
          shortcut: action.shortcut,
        });
      }
    }
    return [...pageHits, ...actionHits];
  }, [query, pages, actions, hits, superSpace]);

  const allHits = useMemo(() => {
    const merged = [...hits, ...localHits];
    const seen = new Set<string>();
    return merged.filter((hit) => {
      if (seen.has(hit.id)) return false;
      seen.add(hit.id);
      return true;
    });
  }, [hits, localHits]);

  const grouped = useMemo(() => {
    return order.map((group) => ({ group, items: allHits.filter((hit) => hit.group === group) })).filter(
      (block) => block.items.length,
    );
  }, [allHits, order]);

  const flat = grouped.flatMap((block) => block.items);

  useEffect(() => {
    if (!open || !superSpace) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key === "r") {
        event.preventDefault();
        const hit = flat.find((item) => item.id === "action-rdv");
        if (hit) {
          onClose();
          router.push(hit.href);
        }
      }
      if (key === "n") {
        event.preventDefault();
        const hit = flat.find((item) => item.id === "action-prop") ?? {
          href: "/super/crm/pipeline?creer=1",
        };
        onClose();
        router.push(hit.href);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, superSpace, flat, onClose, router]);

  if (!open) return null;

  const go = (hit: CommandHit) => {
    onClose();
    router.push(hit.href);
  };

  const emptyHint = superSpace ? "Aucun résultat." : "Aucun résultat dans votre organisation.";

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-[#070B18]/70 px-4 pt-[12vh]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Recherche"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#1C2443] bg-[#0F1428] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-white/10 px-3">
          <Search className="h-4 w-4 text-[#8F98B8]" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder || (superSpace ? "Rechercher…" : "Salariés, offres, formations, documents…")}
            className="h-12 flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-[#8F98B8]"
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((i) => Math.min(flat.length - 1, i + 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((i) => Math.max(0, i - 1));
              }
              if (event.key === "Enter") {
                event.preventDefault();
                const hit = flat[active];
                if (hit) go(hit);
              }
            }}
          />
        </div>
        <div className="max-h-[52vh] overflow-y-auto py-2">
          {loading ? <p className="px-4 py-3 text-[13px] text-[#8F98B8]">Recherche…</p> : null}
          {!loading && query.trim().length >= 2 && flat.length === 0 ? (
            <p className="px-4 py-3 text-[13px] text-[#8F98B8]">{emptyHint}</p>
          ) : null}
          {query.trim().length < 2 && superSpace && grouped.length === 0 ? (
            <p className="px-4 py-3 text-[13px] text-[#8F98B8]">Saisissez au moins 2 caractères, ou utilisez ⌘N / ⌘R.</p>
          ) : null}
          {grouped.map((block) => (
            <div key={block.group} className="px-2 py-1">
              <p className="px-2 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8F98B8]">
                {GROUP_LABEL[block.group]}
              </p>
              {block.items.map((hit) => {
                const index = flat.indexOf(hit);
                return (
                  <button
                    key={hit.id}
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(hit)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left",
                      index === active ? "bg-white/10" : "hover:bg-white/5",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-white">{hit.label}</span>
                      {hit.meta ? <span className="text-[11px] text-[#8F98B8]">{hit.meta}</span> : null}
                    </span>
                    {hit.shortcut ? (
                      <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-[#8F98B8]">
                        {hit.shortcut}
                      </kbd>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {superSpace ? (
          <p className="border-t border-white/10 px-4 py-2 text-[11px] text-[#6E7799]">↑↓ naviguer · ↵ ouvrir · Échap fermer</p>
        ) : null}
      </div>
    </div>
  );
}
