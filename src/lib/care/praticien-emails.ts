const CARE_PRATICIEN_EMAILS = new Set([
  "contentin.cabinet@gmail.com",
  "jessica.contentin@byound.fr",
  "anais.bouquerel@byoundcare.fr",
]);

export function isByoundCarePraticienEmail(email: string | null | undefined) {
  return CARE_PRATICIEN_EMAILS.has(String(email ?? "").trim().toLowerCase());
}
