import { candidaterHrefForSpecialization } from "@/lib/byound-school/program-facts";
import { cfaPublicOrigin } from "@/lib/cfa/dossier-url";

export function cfaPlaquettePath(specialization: string) {
  return `/ecole/programmes/${encodeURIComponent(specialization)}/plaquette`;
}

/** URL publique du PDF — jamais l’URL Storage Supabase. */
export function cfaPlaquetteUrl(specialization: string) {
  return `${cfaPublicOrigin()}${cfaPlaquettePath(specialization)}`;
}

export function cfaCandidaterPublicUrl(specialization: string) {
  return `${cfaPublicOrigin()}${candidaterHrefForSpecialization(specialization)}`;
}
