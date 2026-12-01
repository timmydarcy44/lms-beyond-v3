import Link from "next/link";
import type { ReactNode } from "react";

export type HubOutcomeCard = {
  n: string;
  title: string;
  body: string;
  gradient: string;
  footer?: ReactNode;
};

export function HubOutcomeCards({
  heading,
  cards,
}: {
  heading: string;
  cards: HubOutcomeCard[];
}) {
  return (
    <section className="bg-white px-5 py-20 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">{heading}</h2>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {cards.map((card) => (
            <article
              key={card.n}
              className="relative overflow-hidden rounded-[28px] p-7 text-white"
              style={{ background: card.gradient }}
            >
              <p className="text-6xl font-semibold text-white/15">{card.n}</p>
              <h3 className="mt-6 text-2xl font-semibold leading-tight">{card.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/70">{card.body}</p>
              {card.footer ? <div className="mt-6">{card.footer}</div> : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HubOutcomeLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/15"
    >
      {children}
    </Link>
  );
}

export function HubOutcomePills({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span key={item} className="rounded-full bg-white/10 px-3 py-1.5 text-sm">
          {item}
        </span>
      ))}
    </div>
  );
}
