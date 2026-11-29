import { EdgeLabShell } from "@/components/edge-site/edge-lab-shell";
import { SeoCatalogExtras } from "@/components/edge-site/seo/seo-catalog-extras";
import { organizationJsonLd } from "@/lib/seo/byound-seo";

/** Titles / meta Control SEO (site_seo_pages) : au plus 60 s même sans revalidatePath. */
export const revalidate = 60;

export default function EdgeLabLayout({ children }: { children: React.ReactNode }) {
  return (
    <EdgeLabShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }} />
      {children}
      <SeoCatalogExtras />
    </EdgeLabShell>
  );
}
