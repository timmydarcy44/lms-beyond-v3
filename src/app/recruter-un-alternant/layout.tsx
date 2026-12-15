import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recruter un alternant — simulateur de rémunération | Byound",
  description:
    "Estimez le coût réel d’un alternant pour votre entreprise : salaire, charges et aide à l’embauche, mis à jour avec le SMIC en vigueur.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
