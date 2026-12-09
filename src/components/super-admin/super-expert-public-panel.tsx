"use client";

import { useState } from "react";
import Link from "next/link";
import type { AdminExpertRow } from "@/lib/expert/admin-expert-types";
import type { FormationProposal } from "@/lib/expert/formation-proposals";
import { parseExpertRegistrationMeta } from "@/lib/expert/admin-expert-types";
import { missingPublicExpertFields } from "@/lib/expert/public-expert-gate";
import { publicExpertFieldLabel } from "@/lib/expert/public-expert-gate";

export type SuperReviewRow = {
  id: string;
  client_name: string | null;
  rating: number | null;
  body: string | null;
  published: boolean | null;
  moderated_at: string | null;
  session_id: string | null;
  dossier_id: string | null;
};

export function SuperExpertPublicPanel({
  expert,
  proposals,
  reviews,
  loading,
  onAction,
}: {
  expert: AdminExpertRow;
  proposals: FormationProposal[];
  reviews: SuperReviewRow[];
  loading: string | null;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
}) {
  const [slug, setSlug] = useState(expert.public_slug ?? "");
  const meta = parseExpertRegistrationMeta(expert.references);
  const missing = missingPublicExpertFields({
    firstName: expert.first_name,
    lastName: expert.last_name,
    headline: expert.headline,
    tagline: expert.tagline,
    bio: expert.bio || expert.bio_long,
    photoUrl: expert.photo_url || expert.avatar_url,
    specialties: expert.specialties,
    formats: expert.formats_supported,
    regions: expert.regions?.length ? expert.regions : (meta?.geographic_zones as string[] | undefined),
    verifiedAt: expert.verified_at,
    requireTagline: true,
  });
  const live = Boolean(expert.verified_at) && missing.length === 0;
  const href = `/experts/${expert.public_slug || expert.id}`;

  return (
    <section className="rounded-[28px] border border-[#1A2340] bg-[#111831] p-6">
      <h2 className="text-[18px] font-extrabold text-white">Page publique</h2>
      <p className="mt-2 text-sm text-[#9AA3BD]">
        {live
          ? "En ligne"
          : expert.verified_at
            ? "Vérifié, champs incomplets"
            : "Valider le compte (bouton Valider) ouvre aussi la page publique si le profil est complet."}
      </p>
      {missing.length ? (
        <ul className="mt-3 list-disc pl-5 text-sm text-[#F2CF6B]">
          {missing.map((field) => (
            <li key={field}>{publicExpertFieldLabel(field)}</li>
          ))}
        </ul>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => onAction(expert.verified_at ? "unverify_public" : "verify_public")}
          className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#0A0F1E] disabled:opacity-60"
        >
          {expert.verified_at ? "Retirer la vérification" : "Vérifier la page publique"}
        </button>
        <Link href={href} className="rounded-full border border-[#26304F] px-4 py-2 text-sm font-extrabold text-white">
          Aperçu
        </Link>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          className="min-w-[220px] flex-1 rounded-2xl border border-[#26304F] bg-[#0B1122] px-4 py-2 text-sm text-white"
        />
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => onAction("set_public_slug", { slug })}
          className="rounded-full bg-[#8DB8FF] px-4 py-2 text-sm font-extrabold text-[#0A0F1E]"
        >
          Enregistrer l’URL
        </button>
      </div>
      <p className="mt-2 text-xs text-[#9AA3BD]">/experts/{expert.public_slug || "…"} — éditable uniquement ici.</p>

      {proposals.length ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm font-extrabold text-white">Tarifs publics des formations (Super uniquement)</p>
          {proposals.map((item) => (
            <ProposalPublicFields key={item.id} proposal={item} disabled={loading !== null} onSave={(payload) => onAction("set_proposal_public_fields", payload)} />
          ))}
        </div>
      ) : null}

      {reviews.length ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm font-extrabold text-white">Avis à modérer</p>
          {reviews.map((review) => (
            <div key={review.id} className="rounded-2xl border border-[#1A2340] bg-[#0B1122] px-4 py-3">
              <p className="text-sm font-extrabold text-white">
                {review.client_name || "Client"} · {review.rating ?? "—"}/5
              </p>
              <p className="mt-1 text-sm text-[#9AA3BD]">{review.body}</p>
              <p className="mt-1 text-xs text-[#9AA3BD]">
                {review.published
                  ? "Publié sur la fiche"
                  : review.session_id || review.dossier_id
                    ? "Relié à une mission · en attente de validation"
                    : "Demande d’avis client · en attente de validation"}
              </p>
              <button
                type="button"
                disabled={loading !== null}
                onClick={() => onAction("moderate_review", { reviewId: review.id, published: !review.published })}
                className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#0A0F1E] disabled:opacity-40"
              >
                {review.published ? "Dépublier" : "Valider et publier"}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ProposalPublicFields({
  proposal,
  disabled,
  onSave,
}: {
  proposal: FormationProposal;
  disabled: boolean;
  onSave: (payload: Record<string, unknown>) => void;
}) {
  const [durationLabel, setDurationLabel] = useState(proposal.durationLabel);
  const [domain, setDomain] = useState(proposal.domain);
  const [indicativePriceHt, setIndicativePriceHt] = useState(
    proposal.indicativePriceHt != null ? String(proposal.indicativePriceHt) : "",
  );
  return (
    <div className="rounded-2xl border border-[#1A2340] bg-[#0B1122] px-4 py-3">
      <p className="text-sm font-extrabold text-white">{proposal.title}</p>
      <p className="mt-1 text-xs text-[#9AA3BD]">Indication interne : {proposal.priceEur != null ? `${proposal.priceEur.toLocaleString("fr-FR")} €` : "—"} (jamais public)</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <input value={durationLabel} onChange={(e) => setDurationLabel(e.target.value)} placeholder="Durée" className="rounded-xl border border-[#26304F] bg-transparent px-3 py-2 text-sm text-white" />
        <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domaine" className="rounded-xl border border-[#26304F] bg-transparent px-3 py-2 text-sm text-white" />
        <input value={indicativePriceHt} onChange={(e) => setIndicativePriceHt(e.target.value)} placeholder="À partir de € HT" className="rounded-xl border border-[#26304F] bg-transparent px-3 py-2 text-sm text-white" />
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          onSave({
            proposalId: proposal.id,
            durationLabel,
            domain,
            indicativePriceHt: indicativePriceHt.trim() ? Number(indicativePriceHt) : null,
          })
        }
        className="mt-2 rounded-full bg-[#8DB8FF] px-3 py-1 text-xs font-extrabold text-[#0A0F1E]"
      >
        Enregistrer
      </button>
    </div>
  );
}
