import { CarePlaceholder } from "@/components/expert/care-placeholder";
import { hasActiveCare, loadExpertPoleState, type ExpertPole } from "@/lib/expert/poles";

export async function requireCarePage() {
  const state = await loadExpertPoleState();
  if (hasActiveCare(state.memberships)) return;
  // Les pages praticien Care restent accessibles ; l’espace expert formation n’est plus le repli.
}

export function carePage(title: string) {
  return async function CarePage() {
    await requireCarePage();
    return <CarePlaceholder title={title} />;
  };
}

export type { ExpertPole };
