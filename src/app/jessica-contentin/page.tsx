import Accueil from "@/components/refonte-jessica/Accueil";

export const metadata = {
  title: { absolute: "Jessica Contentin | Neuroéducation & Psychopédagogie à Caen" },
  description:
    "Professeure certifiée en santé, spécialisée en neuroéducation et certifiée en psychopédagogie. Fonctionnement cognitif, apprentissages et neurodéveloppement à Bretteville-sur-Odon, près de Caen.",
  alternates: { canonical: "https://www.jessicacontentin.fr/" },
};

export default function JessicaContentinHomePage() {
  return <Accueil />;
}
