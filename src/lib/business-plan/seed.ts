import type { BpCharge, BpHypothesis, BpVolumes } from "@/lib/business-plan/types";

export const SEED_EXERCICE_LABEL = "Sept. 2027 – août 2028";
export const SEED_EXERCICE_START = "2027-09-01";
export const SEED_EXERCICE_END = "2028-08-31";

export const SEED_HYPOTHESES: BpHypothesis[] = [
  { key: "business_formation_price", label: "Formation Byound Business (2 jours)", value: 4000, unit: "eur", comment: "2 000 € HT la journée en moyenne" },
  { key: "business_day_price", label: "Journée de formation (moyenne)", value: 2000, unit: "eur", comment: "Catalogue CA" },
  { key: "licences_rh_price", label: "Dashboard RH", value: 69, unit: "eur_month", comment: "Tarifs Byound · à partir de" },
  { key: "licences_lms_price", label: "LMS Learning", value: 8, unit: "eur_learner_month", comment: "Tarifs Byound · palier 1–99" },
  { key: "licences_recruit_price", label: "Recrutement", value: 149, unit: "eur_month", comment: "Tarifs Byound · à partir de" },
  { key: "studio_average_price", label: "Byound Studio (moyenne)", value: 500, unit: "eur", comment: "Catalogue CA" },
  { key: "business_trainer_share_pct", label: "Part reversée formateurs et apporteur", value: 30, unit: "pct", comment: "Charges variables Business" },
  { key: "school_opco_amount", label: "Prise en charge OPCO par apprenant (NTC)", value: 8300, unit: "eur", comment: "" },
  { key: "school_invoice_start_pct", label: "Part facturée au démarrage du contrat", value: 40, unit: "pct", comment: "Échéancier facture, distinct de la convention signée" },
  { key: "school_invoice_m7_pct", label: "Part facturée au 7e mois", value: 30, unit: "pct", comment: "" },
  { key: "school_invoice_m10_pct", label: "Part facturée au 10e mois", value: 30, unit: "pct", comment: "" },
  { key: "opco_payment_delay_days", label: "Délai d’encaissement OPCO", value: 90, unit: "days", comment: "Sauf paiement sur le PDC de l’entreprise" },
  { key: "school_admitted_target", label: "Objectif d’apprenants admis", value: 50, unit: "count", comment: "Première rentrée septembre 2028" },
  { key: "school_trainer_cost_pct", label: "Coût des intervenants School", value: 30, unit: "pct", comment: "Sur la valeur de formation dispensée" },
  { key: "licences_arpu", label: "Revenu moyen par client Beyond", value: 250, unit: "eur_month", comment: "Dashboard RH / LMS" },
  { key: "care_formation_price", label: "Formation Byound Care", value: 1470, unit: "eur", comment: "" },
  { key: "care_praticien_price", label: "Parcours praticien", value: 4900, unit: "eur", comment: "" },
  { key: "care_subscription_price", label: "Abonnement réseau Care", value: 220, unit: "eur_month", comment: "" },
  { key: "tresorerie_ouverture", label: "Trésorerie de départ", value: 7000, unit: "eur", comment: "Cash réel en décembre 2027. Byound School à partir de septembre 2028." },
  { key: "vat_exempt_training", label: "Exonération TVA formation", value: 1, unit: "bool", comment: "Charges saisies TTC" },
  { key: "vat_licences_pct", label: "TVA licences Beyond", value: 20, unit: "pct", comment: "Les licences restent soumises à la TVA" },
];

/** Sept.–déc. 2027 à 0. School : aucun contrat sur cet exercice (rentrée sept. 2028). */
export const SEED_VOLUMES: BpVolumes = {
  businessFormations: [0, 0, 0, 0, 2, 3, 4, 4, 4, 5, 2, 0],
  schoolContractsStarted: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  licencesActiveClients: [0, 0, 0, 0, 14, 15, 16, 17, 18, 19, 20, 20],
  careFormations: [0, 0, 0, 0, 1, 1, 1, 2, 1, 2, 1, 0],
  carePraticienParcours: [0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0],
  careSubscribers: [0, 0, 0, 0, 6, 7, 7, 8, 8, 9, 9, 9],
};

/** Campagne janv. → sept. 2028 (première rentrée septembre 2028). */
export const SEED_ADMISSIONS_2028 = [2, 3, 4, 5, 6, 8, 8, 6, 8];

export const SEED_CHARGES: BpCharge[] = [
  { label: "Loyer", category: "fixe", amount: 2500, periodicity: "mensuelle", month: null, status: "valide", comment: "" },
  { label: "Expert-comptable", category: "fixe", amount: 180, periodicity: "mensuelle", month: null, status: "valide", comment: "" },
  { label: "Avocat", category: "fixe", amount: 240, periodicity: "mensuelle", month: null, status: "valide", comment: "" },
  { label: "Marketing / production vidéo", category: "fixe", amount: 2917, periodicity: "mensuelle", month: null, status: "valide", comment: "" },
  { label: "Voiture", category: "fixe", amount: 400, periodicity: "mensuelle", month: null, status: "estimation", comment: "" },
  { label: "Assurance voiture", category: "fixe", amount: 80, periodicity: "mensuelle", month: null, status: "estimation", comment: "" },
  { label: "Mutuelle", category: "fixe", amount: 100, periodicity: "mensuelle", month: null, status: "estimation", comment: "" },
  { label: "Ménage", category: "fixe", amount: 150, periodicity: "mensuelle", month: null, status: "estimation", comment: "" },
  { label: "Assurance professionnelle", category: "fixe", amount: 60, periodicity: "mensuelle", month: null, status: "estimation", comment: "" },
  { label: "Téléphone", category: "fixe", amount: 40, periodicity: "mensuelle", month: null, status: "estimation", comment: "" },
  { label: "Logiciels", category: "fixe", amount: 286, periodicity: "mensuelle", month: null, status: "valide", comment: "Vercel, Cursor, Supabase, Ionos, API IA" },
  { label: "Rémunération", category: "fixe", amount: 2880, periodicity: "mensuelle", month: null, status: "valide", comment: "1 600 € net + charges" },
  { label: "Audit de surveillance Qualiopi", category: "fixe", amount: 1500, periodicity: "ponctuelle", month: "2028-04", status: "estimation", comment: "" },
];
