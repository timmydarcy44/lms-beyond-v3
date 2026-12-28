/** Catalogue de vente Byound — prix issus des tarifs publics et des moyennes métier demandées. */

export type SellableUnit = "jour" | "mois" | "apprenant_mois" | "forfait";

export type SellableItem = {
  id: string;
  family: "formation" | "licences" | "studio" | "care" | "school";
  label: string;
  price: number;
  unit: SellableUnit;
  source: string;
};

export const SELLABLE_CATALOG: SellableItem[] = [
  {
    id: "formation_day",
    family: "formation",
    label: "Journée de formation",
    price: 2000,
    unit: "jour",
    source: "Moyenne HT",
  },
  {
    id: "licence_rh",
    family: "licences",
    label: "Dashboard RH",
    price: 69,
    unit: "mois",
    source: "Tarifs Byound · à partir de",
  },
  {
    id: "licence_lms",
    family: "licences",
    label: "LMS (Learning)",
    price: 8,
    unit: "apprenant_mois",
    source: "Tarifs Byound · palier 1–99",
  },
  {
    id: "licence_recruit",
    family: "licences",
    label: "Recrutement",
    price: 149,
    unit: "mois",
    source: "Tarifs Byound · à partir de",
  },
  {
    id: "studio",
    family: "studio",
    label: "Byound Studio",
    price: 500,
    unit: "forfait",
    source: "Moyenne HT",
  },
  {
    id: "care_abo",
    family: "care",
    label: "Byound Care",
    price: 220,
    unit: "mois",
    source: "Abonnement réseau",
  },
];

export function unitLabel(unit: SellableUnit) {
  if (unit === "jour") return "HT / jour";
  if (unit === "mois") return "HT / mois";
  if (unit === "apprenant_mois") return "HT / apprenant / mois";
  return "HT (moyenne)";
}

export function familyLabel(family: SellableItem["family"]) {
  if (family === "formation") return "Formation";
  if (family === "licences") return "Licences Beyond";
  if (family === "studio") return "Studio";
  if (family === "care") return "Care";
  return "École";
}
