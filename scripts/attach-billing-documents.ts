/**
 * Rattache les factures orphelines aux dossiers quand c’est sûr
 * (UUID dossier, n° de devis unique, cours unique). Jamais sur le titre.
 *
 *   pnpm exec tsx scripts/attach-billing-documents.ts
 */
import path from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import {
  attachBillingDocumentsWhereSafe,
  listUnlinkedBillingDocuments,
} from "../src/lib/entreprise/attach-billing-documents";

dotenv.config({ path: path.join(process.cwd(), ".env.local"), override: true });

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env manquant");
  const service = createClient(url, key);
  const result = await attachBillingDocumentsWhereSafe(service);
  const leftover = await listUnlinkedBillingDocuments(service);
  console.log(
    JSON.stringify(
      {
        attached: result.attached,
        skippedTitleOnly: result.skippedTitleOnly,
        stillUnlinked: leftover.map((row) => ({
          id: row.id,
          org: row.orgName,
          number: row.number,
          objectLabel: row.objectLabel,
        })),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
