import { redirect } from "next/navigation";

import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/ecole/alternative-bts");
}

export default function FormationsBtsRedirectPage() {
  redirect("/ecole/alternative-bts");
}
