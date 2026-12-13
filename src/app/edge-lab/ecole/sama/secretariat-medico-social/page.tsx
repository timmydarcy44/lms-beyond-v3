import { MedicoSocialProgramPage } from "@/components/edge-site/ecole/medico-social-program-page";
import { getByoundProgramFacts } from "@/lib/byound-school/program-facts-server";
import { SAMA_MEDICO_SOCIAL } from "@/lib/ecole/medico-social-programs";
import { getProgramContributors } from "@/lib/expert/program-contributors";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/ecole/sama/secretariat-medico-social");
}

export default async function SamaSecretariatMedicoSocialPage() {
  const [facts, contributors] = await Promise.all([
    getByoundProgramFacts("sama_medico_social"),
    getProgramContributors("Secrétariat médico-social"),
  ]);
  return <MedicoSocialProgramPage program={SAMA_MEDICO_SOCIAL} facts={facts} contributors={contributors} />;
}
