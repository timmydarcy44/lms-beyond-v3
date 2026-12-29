const JESSICA_CABINET_EMAILS = new Set(["contentin.cabinet@gmail.com", "jessica.contentin@byound.fr"]);

const CARE_PRATICIEN_EMAILS = new Set([...JESSICA_CABINET_EMAILS, "anais.bouquerel@byoundcare.fr"]);

function normEmail(email: string | null | undefined) {
  return String(email ?? "").trim().toLowerCase();
}

export function isJessicaCabinetEmail(email: string | null | undefined) {
  return JESSICA_CABINET_EMAILS.has(normEmail(email));
}

export function isByoundCarePraticienEmail(email: string | null | undefined) {
  return CARE_PRATICIEN_EMAILS.has(normEmail(email));
}
