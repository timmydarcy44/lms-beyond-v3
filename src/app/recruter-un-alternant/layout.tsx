import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recruter un alternant — simulateur de rémunération | Byound",
  description:
    "Estimez le salaire de l’alternant et le coût pour l’entreprise selon l’âge, le diplôme et l’année de contrat.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
