import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionCard({
  kicker,
  title,
  action,
  className,
  children,
}: {
  kicker?: string;
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-[32px] bg-white p-6 sm:p-8",
        className,
      )}
    >
      {(kicker || title || action) && (
        <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            {kicker ? (
              <p className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-[#6E5BFF]">
                {kicker}
              </p>
            ) : null}
            {title ? (
              <h2 className="mt-1 text-[28px] font-extrabold tracking-[-0.8px] text-[#0E1230]">
                {title}
              </h2>
            ) : null}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
