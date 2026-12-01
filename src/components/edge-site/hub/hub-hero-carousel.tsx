"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type TransitionEvent } from "react";

export type HubHeroCard = {
  id: string;
  name: string;
  badge: string;
  color: string;
  accroche: string;
  href: string;
  gradient: string;
  posterUrl: string | null;
  videoUrl: string | null;
  playVideo: boolean;
  footnote?: string | null;
  liveLabel: string;
};

const SLIDE_MS = 1600;
const GAP_PX = 12;
const LEAD = 1;
const W_PREV = 168;
const W_ACTIVE = 500;
const W_NEXT = 188;
const W_PEEK = 96;

function cardWidth(offset: number) {
  if (offset === -1) return W_PREV;
  if (offset === 0) return W_ACTIVE;
  if (offset === 1) return W_NEXT;
  if (offset === 2) return W_PEEK;
  return 0;
}

function trackOffset(index: number) {
  let x = 0;
  for (let i = 0; i < index - 1; i += 1) {
    const width = cardWidth(i - index);
    if (width <= 0) continue;
    x += width + GAP_PX;
  }
  return x;
}

function logicalIndex(trackIndex: number, n: number) {
  if (!n) return 0;
  return ((trackIndex - LEAD) % n + n) % n;
}

function CardMedia({
  item,
  offset,
  reduced,
  priority,
}: {
  item: HubHeroCard;
  offset: number;
  reduced: boolean;
  priority?: boolean;
}) {
  const play = offset === 0 && !reduced && item.playVideo && Boolean(item.videoUrl);
  const veil =
    offset === 0
      ? "absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
      : offset === -1
        ? "absolute inset-0 bg-black/45"
        : offset === 1
          ? "absolute inset-0 bg-black/50"
          : "absolute inset-0 bg-black/60";
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[22px]" style={{ background: item.gradient }}>
      {item.posterUrl ? (
        <Image
          src={item.posterUrl}
          alt=""
          fill
          priority={priority}
          sizes="(max-width: 1024px) 100vw, 500px"
          className="object-cover object-center"
        />
      ) : null}
      {play ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={item.videoUrl ?? undefined}
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          poster={item.posterUrl ?? undefined}
        />
      ) : null}
      <div className={veil} />
    </div>
  );
}

export function HubHeroCarousel({
  items,
  ariaLabel,
  ctaLabel,
  prevLabel,
  nextLabel,
  autoMs = 6500,
  initialIndex = 1,
  onCtaClick,
}: {
  items: HubHeroCard[];
  ariaLabel: string;
  ctaLabel: string;
  prevLabel: string;
  nextLabel: string;
  autoMs?: number;
  initialIndex?: number;
  onCtaClick?: (item: HubHeroCard, position: number) => void;
}) {
  const liveId = useId();
  const [index, setIndex] = useState(
    () => LEAD + Math.min(Math.max(initialIndex, 0), Math.max(items.length - 1, 0)),
  );
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [progress, setProgress] = useState(0);
  const [instant, setInstant] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);
  const n = items.length;
  const loopItems = n ? [items[n - 1], ...items, ...items.slice(0, 3)] : [];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 1024px)");
    const sync = () => {
      setReduced(motion.matches);
      setIsDesktop(desktop.matches);
    };
    sync();
    motion.addEventListener("change", sync);
    desktop.addEventListener("change", sync);
    mountedRef.current = true;
    return () => {
      motion.removeEventListener("change", sync);
      desktop.removeEventListener("change", sync);
    };
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (!n) return;
      setIndex(Math.max(0, Math.min(next, LEAD + n + 2)));
    },
    [n],
  );

  const onTrackTransitionEnd = useCallback(
    (event: TransitionEvent<HTMLDivElement>) => {
      if (event.propertyName !== "transform") return;
      const wrap = index >= LEAD + n ? index - n : index < LEAD ? index + n : null;
      if (wrap === null) return;
      setInstant(true);
      setIndex(wrap);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setInstant(false));
      });
    },
    [index, n],
  );

  useEffect(() => {
    if (!isDesktop || reduced || paused || document.hidden || index < LEAD || index >= LEAD + n) return;
    const started = Date.now();
    setProgress(0);
    const tick = window.setInterval(() => {
      const ratio = Math.min(1, (Date.now() - started) / autoMs);
      setProgress(ratio);
      if (ratio >= 1) goTo(index + 1);
    }, 80);
    return () => window.clearInterval(tick);
  }, [autoMs, goTo, index, isDesktop, n, paused, reduced]);

  useEffect(() => {
    const onVis = () => setPaused((current) => current || document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const visualIndex = logicalIndex(index, n);
  const active = items[visualIndex];

  useEffect(() => {
    if (isDesktop) return;
    const node = scrollerRef.current?.children[visualIndex] as HTMLElement | undefined;
    node?.scrollIntoView({ inline: "start", block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [isDesktop, reduced, visualIndex]);

  const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
  const slideTransition = reduced || instant ? "none" : `transform ${SLIDE_MS}ms ${easing}`;
  const cardTransition =
    reduced || instant ? "none" : `width ${SLIDE_MS}ms ${easing}, margin ${SLIDE_MS}ms ${easing}, opacity ${SLIDE_MS}ms ${easing}`;

  if (!n) return null;

  return (
    <div
      className="relative h-full"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(document.hidden)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(document.hidden);
        }
      }}
    >
      <p id={liveId} className="sr-only" aria-live="polite">
        {active?.liveLabel}, {visualIndex + 1} sur {items.length}
      </p>

      <div className="mb-3 flex items-center justify-between gap-3 lg:hidden">
        <p className="text-xs text-white/50">
          {visualIndex + 1} / {items.length}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-full border border-white/20 text-white"
            aria-label={prevLabel}
            onClick={() => goTo(index - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-full border border-white/20 text-white"
            aria-label={nextLabel}
            onClick={() => goTo(index + 1)}
          >
            ›
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 lg:hidden"
        onScroll={(event) => {
          if (!mountedRef.current || window.matchMedia("(min-width: 1024px)").matches) return;
          const el = event.currentTarget;
          const i = Math.round(el.scrollLeft / Math.max(el.clientWidth, 1));
          if (i !== visualIndex && i >= 0 && i < items.length) setIndex(LEAD + i);
        }}
      >
        {items.map((item, i) => (
          <article
            key={item.id}
            className="relative h-[520px] w-[min(100%,420px)] shrink-0 snap-start overflow-hidden rounded-[22px]"
            aria-label={item.liveLabel}
            aria-roledescription="slide"
          >
            <CardMedia item={item} offset={i === visualIndex ? 0 : 1} reduced={reduced} />
            <div className="relative flex h-full flex-col justify-end p-6">
              <p className="text-[11px] font-medium" style={{ color: item.color }}>
                {item.badge}
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{item.name}</p>
              <p className="mt-1 text-sm text-white/75">{item.accroche}</p>
              {item.footnote ? <p className="mt-2 text-[11px] text-white/50">{item.footnote}</p> : null}
              <Link
                href={item.href}
                onClick={() => onCtaClick?.(item, i + 1)}
                className="mt-5 inline-flex min-h-11 w-fit items-center rounded-full bg-white px-5 text-sm font-semibold text-[#070C1C]"
              >
                {ctaLabel}
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div className="relative hidden h-full min-h-[620px] lg:block">
        <div
          className="absolute left-0 top-0 flex h-full items-stretch will-change-transform"
          style={{
            transform: `translate3d(${-trackOffset(index)}px, 0, 0)`,
            transition: slideTransition,
          }}
          onTransitionEnd={onTrackTransitionEnd}
        >
          {loopItems.map((item, i) => {
            const offset = i - index;
            const isActive = offset === 0;
            const visible = offset >= -1 && offset <= 2;
            const width = cardWidth(offset);
            return (
              <article
                key={`${item.id}-${i}`}
                className="relative h-full shrink-0 overflow-hidden rounded-[22px] shadow-[0_24px_70px_rgba(0,0,0,0.35)]"
                style={{
                  width,
                  marginRight: visible && offset < 2 ? GAP_PX : 0,
                  opacity: offset === -1 ? 0.7 : visible ? 1 : 0,
                  pointerEvents: visible ? "auto" : "none",
                  transition: cardTransition,
                }}
                aria-label={item.liveLabel}
                aria-roledescription="slide"
                aria-hidden={!isActive}
              >
                <CardMedia item={item} offset={offset} reduced={reduced} priority={isActive} />
                {isActive ? (
                  <div className="relative flex h-full flex-col justify-end p-7">
                    <p className="text-[11px] font-medium tracking-wide" style={{ color: item.color }}>
                      {item.badge}
                    </p>
                    <p className="mt-2 text-[2rem] font-semibold leading-tight tracking-tight">{item.name}</p>
                    <p className="mt-1.5 max-w-[20rem] text-sm text-white/75">{item.accroche}</p>
                    {item.footnote ? <p className="mt-2 text-[11px] text-white/50">{item.footnote}</p> : null}
                    <Link
                      href={item.href}
                      onClick={() => onCtaClick?.(item, visualIndex + 1)}
                      className="mt-5 inline-flex min-h-11 w-fit items-center rounded-full bg-white px-5 text-sm font-semibold text-[#070C1C]"
                    >
                      {ctaLabel}
                    </Link>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden">
                      <div className="h-full origin-left bg-white/80" style={{ transform: `scaleX(${progress})` }} />
                    </div>
                  </div>
                ) : visible ? (
                  <button
                    type="button"
                    className="absolute inset-0 flex flex-col justify-end p-4 text-left"
                    onClick={() => goTo(i)}
                    aria-label={`Afficher ${item.name}`}
                  >
                    {offset > 0 ? (
                      <span className="text-[13px] font-medium leading-tight text-white/85">{item.name}</span>
                    ) : null}
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>

      <div className="sr-only">
        <button type="button" onClick={() => goTo(index - 1)}>
          {prevLabel}
        </button>
        <button type="button" onClick={() => goTo(index + 1)}>
          {nextLabel}
        </button>
      </div>
    </div>
  );
}
