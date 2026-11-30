import Link from "next/link";

export function BtsSeekerBanner({
  bts,
  href,
}: {
  bts: string;
  href: string;
}) {
  return (
    <aside className="border-y border-[#1C2443] bg-[#0E1430] px-5 py-5 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-white/75">
          Vous cherchiez un {bts} ? Byound School prépare un titre professionnel de même niveau
          (niveau 5, Bac+2), en alternative — pas un BTS.
        </p>
        <Link
          href={href}
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#070C1C]"
        >
          Voir l’alternative
        </Link>
      </div>
    </aside>
  );
}
