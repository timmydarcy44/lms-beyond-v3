import type { Metadata } from "next";
import { EdgeBusinessFormerEquipesPage } from "@/components/edge-site/business/edge-business-former-equipes-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { fetchPublicTrainingCourses } from "@/lib/training-courses/queries";
import { getServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Catalogue de formations pour particuliers | Byound",
  description:
    "Formations courtes en ligne et intensives : IA, no-code, vente et management. Catalogue Byound pour particuliers.",
};

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await getServerClient();
  const courses = await fetchPublicTrainingCourses(supabase, "particulier");
  const params = await searchParams;

  return (
    <EdgePremiumShell overlayNav={false}>
      <EdgeBusinessFormerEquipesPage
        initialCourses={courses}
        audience="life"
        initialQuery={first(params.q)}
        initialFormat={first(params.format)}
        initialTheme={first(params.theme)}
        initialFinancement={first(params.financement)}
      />
    </EdgePremiumShell>
  );
}
