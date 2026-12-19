import Cabinet from "@/components/refonte-jessica/Cabinet";

export const metadata = {
  title: { absolute: "Le cabinet | Jessica Contentin, Neuroéducation à Caen" },
  description:
    "Cabinet indépendant de neuroéducation à Bretteville-sur-Odon, près de Caen : bureau, espace enfant, salle d’attente, adresse et prise de rendez-vous.",
  alternates: { canonical: "https://www.jessicacontentin.fr/cabinet" },
};

export default function JessicaCabinetPage() {
  return <Cabinet />;
}
