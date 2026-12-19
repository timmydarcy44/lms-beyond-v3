import Tarifs from "@/components/refonte-jessica/Tarifs";

export const metadata = {
  title: { absolute: "Tarifs | Jessica Contentin, Neuroéducation à Caen" },
  description:
    "Première consultation de neuroéducation à 95 €, bilan neuroéducatif fonctionnel sur mesure et accompagnements individualisés à Bretteville-sur-Odon, près de Caen.",
  alternates: { canonical: "https://www.jessicacontentin.fr/jessica-contentin/consultations" },
};

export default function ConsultationsPage() {
  return <Tarifs />;
}
