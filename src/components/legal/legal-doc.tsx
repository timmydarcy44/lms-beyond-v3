import type { ReactNode } from "react";
import Link from "next/link";
import { Manrope } from "next/font/google";
import { BYOUND_COMPANY, companyPostalAddress, ndaActivityDeclaration } from "@/lib/company";

const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
});

export function LegalDoc({
  kicker,
  title,
  intro,
  children,
}: {
  kicker?: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className={`${manrope.className} min-h-screen bg-[#0A0B12] px-4 py-10 text-[#F3F4FA]`}>
      <div className="mx-auto max-w-xl space-y-6">
        <header className="flex items-center gap-2.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6E5BFF] text-sm font-extrabold text-white">
              B
            </span>
            <span className="text-base font-extrabold tracking-[-0.02em]">Byound</span>
          </Link>
        </header>

        <section className="rounded-[24px] bg-[#15171E] p-5">
          {kicker ? <p className="text-xs font-semibold text-[#B7AEFF]">{kicker}</p> : null}
          <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.03em]">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#9AA0B5]">{intro}</p>
        </section>

        <section className="space-y-5 rounded-[24px] bg-[#15171E] p-5 text-sm leading-relaxed text-[#9AA0B5]">
          {children}
        </section>

        <nav className="flex flex-wrap gap-x-4 gap-y-2 px-1 text-xs text-[#9AA0B5]">
          <Link href="/mentions-legales" className="underline hover:text-white">
            Mentions légales
          </Link>
          <Link href="/confidentialite" className="underline hover:text-white">
            Confidentialité
          </Link>
          <Link href="/cookies" className="underline hover:text-white">
            Cookies
          </Link>
          <Link href="/cgv" className="underline hover:text-white">
            CGV
          </Link>
        </nav>

        <footer className="px-1 pb-6 text-center text-xs leading-relaxed text-[#6B7288]">
          {BYOUND_COMPANY.legal_name} · SIRET {BYOUND_COMPANY.siret} · TVA {BYOUND_COMPANY.vat_intra}
          <br />
          {companyPostalAddress()}
          <br />
          {ndaActivityDeclaration(BYOUND_COMPANY.nda)}
        </footer>
      </div>
    </main>
  );
}

export function LegalH2({ children }: { children: ReactNode }) {
  return <h2 className="text-sm font-bold text-white">{children}</h2>;
}
