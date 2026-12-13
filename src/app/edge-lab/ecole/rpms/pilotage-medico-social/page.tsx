import { MedicoSocialProgramPage } from "@/components/edge-site/ecole/medico-social-program-page";
import { getByoundProgramFacts } from "@/lib/byound-school/program-facts-server";
import { RPMS_MEDICO_SOCIAL } from "@/lib/ecole/medico-social-programs";
import { getProgramContributors } from "@/lib/expert/program-contributors";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/ecole/rpms/pilotage-medico-social");
}

export default async function RpmsPilotageMedicoSocialPage() {
  const [facts, contributors] = await Promise.all([
    getByoundProgramFacts("rpms_medico_social"),
    getProgramContributors("Pilotage médico-social"),
  ]);
  return <MedicoSocialProgramPage program={RPMS_MEDICO_SOCIAL} facts={facts} contributors={contributors} />;
}
