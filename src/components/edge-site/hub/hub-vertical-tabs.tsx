"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type HubVerticalTabItem = {
  id: string;
  label: string;
  question: string;
  color: string;
  textColor: string;
  countLabel?: string;
};

function tint(color: string, alphaHex: string) {
  return `${color}${alphaHex}`;
}

export function HubVerticalTabs<T extends HubVerticalTabItem>({
  items,
  ariaLabel,
  defaultId,
  renderPanel,
}: {
  items: T[];
  ariaLabel: string;
  defaultId?: string | null;
  renderPanel: (item: T, compact?: boolean, selected?: boolean) => ReactNode;
}) {
  const baseId = useId();
  const fallback = defaultId && items.some((item) => item.id === defaultId) ? defaultId : items[0]?.id;
  const [activeId, setActiveId] = useState(fallback);
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const hoverTimer = useRef<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (fallback) setActiveId(fallback);
  }, [fallback]);

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash && items.some((item) => item.id === hash)) setActiveId(hash);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [items]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktop(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    return () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    };
  }, []);

  const activate = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const onTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      const last = items.length - 1;
      let next = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = index === last ? 0 : index + 1;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = last;
      else return;
      event.preventDefault();
      const id = items[next]?.id;
      if (!id) return;
      activate(id);
      tabRefs.current[next]?.focus();
    },
    [activate, items],
  );

  const startHover = (id: string) => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => activate(id), 150);
  };

  const cancelHover = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
  };

  if (!items.length) return null;

  const showDesktop = desktop !== false;
  const showMobile = desktop !== true;

  return (
    <div>
      {showDesktop ? (
      <div className="hidden lg:grid lg:grid-cols-[420px_minmax(0,1fr)] lg:items-stretch lg:gap-8">
        <div
          role="tablist"
          aria-label={ariaLabel}
          aria-orientation="vertical"
          className="flex h-[540px] flex-col gap-2"
        >
          {items.map((item, index) => {
            const selected = item.id === activeId;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${item.id}`}
                aria-controls={item.id}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => activate(item.id)}
                onMouseEnter={() => startHover(item.id)}
                onMouseLeave={cancelHover}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className="flex min-h-0 flex-1 items-center gap-3 rounded-[22px] border px-4 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#0B0F1E] focus-visible:ring-offset-2"
                style={{
                  borderWidth: selected ? 1.5 : 1,
                  borderColor: selected ? item.color : "#E7E7EC",
                  backgroundColor: selected ? tint(item.color, "14") : "#FFFFFF",
                }}
              >
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-[#0B0F1E]">{item.label}</span>
                  <span className="mt-0.5 block text-sm text-[#5C6378]">{item.question}</span>
                </span>
                {item.countLabel ? (
                  <span
                    className="shrink-0 text-sm font-semibold"
                    style={{ color: selected ? item.textColor : "#5C6378" }}
                  >
                    {item.countLabel}
                  </span>
                ) : (
                  <span className="shrink-0 text-sm font-semibold" style={{ color: selected ? item.textColor : "#5C6378" }}>
                    →
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative h-[540px] overflow-hidden rounded-[30px]">
          {items.map((item) => {
            const selected = item.id === activeId;
            return (
              <div
                key={item.id}
                role="tabpanel"
                id={item.id}
                aria-labelledby={`${baseId}-tab-${item.id}`}
                aria-hidden={!selected}
                className={`absolute inset-0 scroll-mt-28 ${selected ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"} motion-safe:transition-opacity motion-safe:duration-[250ms]`}
              >
                {renderPanel(item, false, selected)}
              </div>
            );
          })}
        </div>
      </div>
      ) : null}

      {showMobile ? (
      <div className="space-y-2 lg:hidden">
        {items.map((item) => {
          const open = item.id === activeId;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-[22px] border"
              style={{
                borderWidth: open ? 1.5 : 1,
                borderColor: open ? item.color : "#E7E7EC",
                backgroundColor: open ? tint(item.color, "14") : "#FFFFFF",
              }}
            >
              <button
                type="button"
                className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left"
                aria-expanded={open}
                onClick={() => activate(item.id)}
              >
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-[#0B0F1E]">{item.label}</span>
                  <span className="mt-0.5 block text-sm text-[#5C6378]">{item.question}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold" style={{ color: open ? item.textColor : "#5C6378" }}>
                  {item.countLabel ?? "→"}
                </span>
              </button>
              {open ? (
                <div className="px-3 pb-3">{renderPanel(item, true, true)}</div>
              ) : (
                <div className="sr-only">{renderPanel(item, true, false)}</div>
              )}
            </div>
          );
        })}
      </div>
      ) : null}
    </div>
  );
}
