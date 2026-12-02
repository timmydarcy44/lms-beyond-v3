import { listUnlinkedBillingDocuments } from "@/lib/entreprise/attach-billing-documents";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function UnlinkedBillingPage() {
  const db = getServiceRoleClient();
  const documents = db ? await listUnlinkedBillingDocuments(db) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9AA3BD]">Facturation</p>
      <h1 className="mt-2 text-3xl font-extrabold">Documents à rattacher</h1>
      <p className="mt-2 text-sm text-[#9AA3BD]">
        Factures sans dossier de formation. Le rattachement se fait uniquement sur un identifiant sûr (dossier,
        n° de devis unique, cours unique) — jamais sur le titre.
      </p>
      {documents.length === 0 ? (
        <p className="mt-8 rounded-3xl bg-[#111831] px-5 py-8 text-sm text-[#9AA3BD]">Aucune facture orpheline.</p>
      ) : (
        <ul className="mt-6 space-y-2">
          {documents.map((doc) => (
            <li key={doc.id} className="rounded-2xl bg-[#111831] px-5 py-4">
              <p className="font-semibold">{doc.number || "Sans numéro"}</p>
              <p className="text-sm text-[#9AA3BD]">
                {doc.orgName || doc.orgId}
                {doc.objectLabel ? ` · objet : ${doc.objectLabel}` : ""}
                {doc.quoteNumber ? ` · devis ${doc.quoteNumber}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
