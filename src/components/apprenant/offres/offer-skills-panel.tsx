import Link from "next/link";
import { proveSkillHref, type LearnerOfferDto } from "@/lib/offres/offer-match-display";

export function OfferSkillsPanel({ offer }: { offer: LearnerOfferDto }) {
  return (
    <div className="grid gap-6 border-t border-[#1C2443] px-4 py-4 md:grid-cols-2 md:px-5">
      <div>
        <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6BE39B]">
          Vous avez déjà · {offer.have.length}
        </p>
        {offer.have.length ? (
          <div className="flex flex-wrap gap-2">
            {offer.have.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#6BE39B]/35 bg-[#6BE39B]/10 px-2.5 py-1 text-[12px] font-medium text-[#6BE39B]"
              >
                <span aria-hidden>✓</span>
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-[#8F98B8]">
            Aucune compétence prouvée en commun pour l’instant.
          </p>
        )}
      </div>
      <div>
        <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F2CF6B]">
          À prouver · {offer.need.length}
        </p>
        {offer.need.length ? (
          <div className="flex flex-wrap gap-2">
            {offer.need.map((skill) => (
              <Link
                key={skill}
                href={proveSkillHref(skill)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#F2CF6B]/45 bg-transparent px-2.5 py-1 text-[12px] font-medium text-[#F2CF6B] transition hover:bg-[#F2CF6B]/10"
              >
                <span aria-hidden>+</span>
                {skill}
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-[#8F98B8]">Toutes les compétences requises sont déjà prouvées.</p>
        )}
      </div>
    </div>
  );
}
