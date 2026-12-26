import Link from "next/link";
import { CalendarDays, FileText, FolderOpen, HeartHandshake, Receipt, Sparkles } from "lucide-react";
import { praticienPaths } from "@/lib/care/dashboard-paths";

const LINKS = [
  { href: praticienPaths.dossiers, label: "Mes clients", hint: "Patients et familles", icon: FolderOpen },
  { href: praticienPaths.facturation, label: "Facturation", hint: "Séances, suppléments, envoi au client", icon: Receipt },
  { href: praticienPaths.prestations, label: "Prestations", hint: "Tarifs de votre cabinet", icon: FileText },
  { href: praticienPaths.rendezVous, label: "Rendez-vous", hint: "Demandes et agenda Care", icon: CalendarDays },
  { href: praticienPaths.disponibilites, label: "Disponibilités", hint: "Créneaux visio et cabinet", icon: HeartHandshake },
  { href: praticienPaths.tests, label: "Byound tests", hint: "Bilans envoyés aux patients", icon: Sparkles },
];

export function PraticienCareHome() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--care-accent,#E9B8C2)]">Byound Care</p>
      <h1 className="mt-2 text-[32px] font-extrabold tracking-tight text-white min-[760px]:text-[40px]">Tableau de bord</h1>
      <p className="mt-3 max-w-xl text-sm text-[#B5BAC6]">
        Cabinet, patients, tests et facturation. C’est l’espace des praticiens présents sur Byound Care.
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-[28px] border border-white/[0.08] bg-white/[0.05] p-5 transition hover:bg-white/[0.08]"
            >
              <Icon className="h-5 w-5 text-[var(--care-accent,#E9B8C2)]" />
              <p className="mt-3 text-base font-extrabold text-white">{item.label}</p>
              <p className="mt-1 text-sm text-[#B5BAC6]">{item.hint}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
