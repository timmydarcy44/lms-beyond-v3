"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { CommandHit, CommandPaletteGroupId } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

const GROUP_LABEL: Record<CommandPaletteGroupId, string> = {
  salaries: "Salariés",
  offres: "Offres",
  formations: "Formations",
  documents: "Documents",
};

const ORDER: CommandPaletteGroupId[] = ["salaries", "offres", "formations", "documents"];

export function CommandPalette({
  open,
  onClose,
  space,
}: {
  open: boolean;
  onClose: () => void;
  space: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CommandHit[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);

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
      fetch(`/api/nav-search?space=${encodeURIComponent(space)}&q=${encodeURIComponent(q)}`, {
        credentials: "include",
      })
        .then(async (res) => {
          const json = (await res.json()) as { hits?: CommandHit[] };
          setHits(json.hits ?? []);
          setActive(0);
        })
        .catch(() => setHits([]))
        .finally(() => setLoading(false));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, query, space]);

  const grouped = useMemo(() => {
    return ORDER.map((group) => ({ group, items: hits.filter((hit) => hit.group === group) })).filter(
      (block) => block.items.length,
    );
  }, [hits]);

  const flat = grouped.flatMap((block) => block.items);

  if (!open) return null;

  const go = (hit: CommandHit) => {
    onClose();
    router.push(hit.href);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-[#070B18]/55 px-4 pt-[12vh]" onClick={onClose}>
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
            placeholder="Salariés, offres, formations, documents…"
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
            <p className="px-4 py-3 text-[13px] text-[#8F98B8]">Aucun résultat dans votre organisation.</p>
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
                      "flex w-full flex-col rounded-xl px-3 py-2 text-left",
                      index === active ? "bg-white/10" : "hover:bg-white/5",
                    )}
                  >
                    <span className="text-[13px] font-semibold text-white">{hit.label}</span>
                    {hit.meta ? <span className="text-[11px] text-[#8F98B8]">{hit.meta}</span> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
