import Link from "next/link";
import type { ReactNode } from "react";

export type HubOpenBadgeField = { label: string; value: string; accent?: boolean };

export type HubOpenBadgesContent = {
  kicker: string;
  title: string;
  steps: Array<{ title: string; body: string }>;
  footer?: string;
  moreHref: string;
  moreLabel?: string;
  pill?: string;
  cardKicker: string;
  cardTitle: string;
  cardSubtitle: string;
  cardMark?: ReactNode;
  fields: HubOpenBadgeField[];
  cardNote?: string;
  visual?: ReactNode;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

export function HubOpenBadges({ content }: { content: HubOpenBadgesContent }) {
  return (
    <section className="bg-[#0A1024] px-5 py-20 text-[#F2F4FA] sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-[1440px] items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9AA3BD]">{content.kicker}</p>
          <h2 className="mt-4 max-w-xl text-3xl font-semibold leading-[1.12] tracking-tight sm:text-[2.5rem]">
            {content.title}
          </h2>
          <ol className="mt-10 space-y-5">
            {content.steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6E5BFF] text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#9AA3BD]">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          {content.footer ? (
            <p className="mt-8 max-w-xl text-sm leading-relaxed text-[#9AA3BD]">{content.footer}</p>
          ) : null}
          {content.moreLabel ? (
            <div className={content.footer ? "mt-6" : "mt-8"}>
              <Link href={content.moreHref} className="inline-flex min-h-11 items-center text-sm font-semibold text-white">
                {content.moreLabel}
              </Link>
            </div>
          ) : null}
        </div>

        <div className="relative">
          {content.pill ? (
          <div className="absolute -right-2 -top-3 z-10 rounded-full bg-[#6BE39B] px-3 py-1 text-[11px] font-semibold text-[#0A1024]">
            {content.pill}
          </div>
          ) : null}
          {content.visual ? (
            <div className="pt-4">{content.visual}</div>
          ) : (
          <article className="rounded-[28px] border border-[#1C2443] bg-[#0E1430] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.35)] sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9AA3BD]">{content.cardKicker}</p>
            <div className="mt-5 flex items-start gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#6E5BFF] text-lg font-semibold"
                aria-hidden
              >
                {content.cardMark ?? "OB"}
              </div>
              <div>
                <p className="text-xl font-semibold">{content.cardTitle}</p>
                <p className="mt-1 text-sm text-[#9AA3BD]">{content.cardSubtitle}</p>
              </div>
            </div>
            <dl className="mt-6 space-y-2.5 text-sm">
              {content.fields.map((field, index) => (
                <div
                  key={field.label}
                  className={`flex justify-between gap-4 py-2 ${index < content.fields.length - 1 ? "border-b border-[#1C2443]" : ""}`}
                >
                  <dt className="text-[#9AA3BD]">{field.label}</dt>
                  <dd className={field.accent ? "font-medium text-[#6BE39B]" : "text-right"}>{field.value}</dd>
                </div>
              ))}
            </dl>
            {content.cardNote ? <p className="mt-4 text-xs text-[#9AA3BD]">{content.cardNote}</p> : null}
            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                href={content.primaryHref}
                className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#0B0F1E]"
              >
                {content.primaryLabel}
              </Link>
              <Link
                href={content.secondaryHref}
                className="inline-flex min-h-11 items-center rounded-full border border-[#1C2443] px-5 text-sm font-semibold text-white hover:bg-white/5"
              >
                {content.secondaryLabel}
              </Link>
            </div>
          </article>
          )}
        </div>
      </div>
    </section>
  );
}
