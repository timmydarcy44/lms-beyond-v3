import { format, startOfWeek } from "date-fns";
import { fr } from "date-fns/locale";

/** Lundi de la semaine en cours (semaine ISO, lundi = 1). */
export function mondayOfCurrentWeek(now = new Date()): Date {
  return startOfWeek(now, { weekStartsOn: 1 });
}

export function weekSubtitleFr(now = new Date()): string {
  const monday = mondayOfCurrentWeek(now);
  return `Semaine du ${format(monday, "d MMMM yyyy", { locale: fr })} · données agrégées et anonymes`;
}

export function weekMondayLabelFr(now = new Date()): string {
  return format(mondayOfCurrentWeek(now), "d MMMM yyyy", { locale: fr });
}
