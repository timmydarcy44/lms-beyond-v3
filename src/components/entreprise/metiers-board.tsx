"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MoreHorizontal, Pencil, Plus, Search, Target, Trash2, TrendingUp, X } from "lucide-react";
import { toast } from "sonner";
import {
  invalidateEnterpriseOverviewCache,
  useOptionalEnterpriseOverviewContext,
} from "@/components/enterprise/enterprise-overview-provider";
import type { EntrepriseEmployee } from "@/lib/entreprise/overview-types";
import { cn } from "@/lib/utils";

export type MetierRole = {
  id: string;
  title: string;
  description: string;
  hard_skills: string[];
  soft_skills: Array<{ label: string; score: number }>;
  created_at?: string | null;
};

const PALETTES = [
  {
    header: "linear-gradient(135deg, #7B5CFF 0%, #5B3FE8 100%)",
    chip: "bg-[#EEE9FF] text-[#5B3FE8]",
    bar: "#7B5CFF",
    track: "#EDE9FE",
    footer: "text-[#6E5BFF]",
    icon: Target,
  },
  {
    header: "linear-gradient(135deg, #FF7A59 0%, #FF5C6A 100%)",
    chip: "bg-[#FFE8E2] text-[#C2410C]",
    bar: "#FF7A59",
    track: "#FFE4DC",
    footer: "text-[#E11D48]",
    icon: TrendingUp,
  },
];

const AVATAR_COLORS = ["#6E5BFF", "#FF7A59", "#22C38E", "#3D7BFF", "#F59E0B"];

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function matchesRole(jobTitle: string | null | undefined, roleTitle: string) {
  const job = fold(jobTitle ?? "");
  const role = fold(roleTitle);
  if (!job || !role) return false;
  return job === role || job.includes(role) || role.includes(job);
}

function initials(employee: EntrepriseEmployee) {
  const a = (employee.first_name ?? "").trim()[0] ?? "";
  const b = (employee.last_name ?? "").trim()[0] ?? "";
  return `${a}${b}`.toUpperCase() || "?";
}

function fullName(employee: EntrepriseEmployee) {
  return `${employee.first_name ?? ""} ${employee.last_name ?? ""}`.trim() || "Collaborateur";
}

export function MetiersBoard({
  roles,
  loading,
  onAdd,
  onEdit,
  onDelete,
}: {
  roles: MetierRole[];
  loading: boolean;
  onAdd: () => void;
  onEdit: (role: MetierRole) => void;
  onDelete: (roleId: string) => void;
}) {
  const overview = useOptionalEnterpriseOverviewContext();
  const employees = overview?.data?.employees ?? [];
  const [assignRole, setAssignRole] = useState<MetierRole | null>(null);

  const withoutRole = employees.filter(
    (e) => !roles.some((role) => matchesRole(e.job_title, role.title)),
  );

  return (
    <>
      <header className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B9A8FF]">Équipe</p>
          <h1 className="mt-2 text-[40px] font-extrabold leading-none tracking-tight text-white min-[760px]:text-[44px]">
            Vos métiers
          </h1>
          <p className="mt-2 text-sm text-[#C3CBF0]">
            Ce que chaque rôle sait faire, et la façon dont il le fait.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {withoutRole.length > 0 ? (
            <button
              type="button"
              onClick={() => roles[0] && setAssignRole(roles[0])}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-sm font-semibold text-white"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFB547] text-[11px] font-extrabold text-[#3A2200]">
                !
              </span>
              {withoutRole.length} collaborateur{withoutRole.length > 1 ? "s" : ""} sans métier
              <span className="text-[#C9BCFF]">Assigner →</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-extrabold text-[#2E1C9E]"
          >
            <Plus className="h-4 w-4" />
            Ajouter un métier
          </button>
        </div>
      </header>

      {loading ? (
        <div className="grid gap-5 min-[900px]:grid-cols-2 min-[1280px]:grid-cols-3">
          <div className="h-[340px] animate-pulse rounded-[28px] bg-white/10" />
          <div className="h-[340px] animate-pulse rounded-[28px] bg-white/10" />
        </div>
      ) : (
        <section className="grid gap-5 min-[900px]:grid-cols-2 min-[1280px]:grid-cols-3">
          {roles.map((role, index) => {
            const people = employees.filter((e) => matchesRole(e.job_title, role.title));
            return (
              <MetierCard
                key={role.id}
                role={role}
                palette={PALETTES[index % PALETTES.length]!}
                people={people}
                onAssign={() => setAssignRole(role)}
                onEdit={() => onEdit(role)}
                onDelete={() => onDelete(role.id)}
              />
            );
          })}
          <button
            type="button"
            onClick={onAdd}
            className="flex min-h-[340px] flex-col items-center justify-center rounded-[28px] border border-dashed border-white/25 px-6 text-center text-white"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl font-light text-[#7B5CFF]">
              +
            </span>
            <p className="mt-4 text-lg font-extrabold">Ajouter un métier</p>
            <p className="mt-1 max-w-[220px] text-sm text-[#C3CBF0]">
              Décrivez un rôle et ce qu’on attend de lui.
            </p>
          </button>
        </section>
      )}

      {assignRole ? (
        <AssignMetierPanel
          role={assignRole}
          roles={roles}
          employees={employees}
          onClose={() => setAssignRole(null)}
          onDone={() => {
            setAssignRole(null);
            void overview?.reload(true);
            invalidateEnterpriseOverviewCache();
          }}
        />
      ) : null}
    </>
  );
}

function MetierCard({
  role,
  palette,
  people,
  onAssign,
  onEdit,
  onDelete,
}: {
  role: MetierRole;
  palette: (typeof PALETTES)[number];
  people: EntrepriseEmployee[];
  onAssign: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const Icon = palette.icon;
  const shown = people.slice(0, 2);
  const extra = Math.max(0, people.length - shown.length);
  const [menu, setMenu] = useState(false);

  return (
    <article className="overflow-hidden rounded-[28px] bg-white shadow-[0_18px_40px_rgba(16,26,85,0.18)]">
      <div className="relative px-5 pb-4 pt-5 text-white" style={{ background: palette.header }}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[20px] font-extrabold leading-tight">{role.title}</h2>
              {role.description ? (
                <p className="mt-1 line-clamp-2 text-sm text-white/80">{role.description}</p>
              ) : null}
            </div>
          </div>
          <div className="relative">
            <button
              type="button"
              aria-label="Actions"
              className="rounded-full p-1.5 hover:bg-white/15"
              onClick={() => setMenu((v) => !v)}
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
            {menu ? (
              <div className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-2xl bg-white py-1 text-sm text-[#0B0F1E] shadow-xl">
                <button type="button" className="flex w-full items-center gap-2 px-3 py-2 hover:bg-[#F4F5FA]" onClick={() => { setMenu(false); onEdit(); }}>
                  <Pencil className="h-4 w-4" /> Modifier
                </button>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50" onClick={() => { setMenu(false); onDelete(); }}>
                  <Trash2 className="h-4 w-4" /> Supprimer
                </button>
              </div>
            ) : null}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center">
            {shown.map((person, i) => (
              <span
                key={person.id}
                className="-ml-1 first:ml-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[10px] font-extrabold"
                style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length], zIndex: 4 - i }}
              >
                {initials(person)}
              </span>
            ))}
            {extra > 0 ? (
              <span className="-ml-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-white/20 text-[10px] font-extrabold">
                +{extra}
              </span>
            ) : null}
            <span className="ml-2 text-sm font-semibold text-white/90">
              {people.length} personne{people.length > 1 ? "s" : ""}
            </span>
          </div>
          <button
            type="button"
            onClick={onAssign}
            className="rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-[#2E1C9E]"
          >
            Assigner
          </button>
        </div>
      </div>
      <div className="px-5 py-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A90B0]">Savoir-faire</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {role.hard_skills.length ? (
            role.hard_skills.slice(0, 6).map((skill) => (
              <span key={skill} className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold", palette.chip)}>
                {skill}
              </span>
            ))
          ) : (
            <span className="text-sm text-[#8A90B0]">Aucun pour l’instant</span>
          )}
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A90B0]">Savoir-être attendu</p>
        <div className="mt-2 space-y-2.5">
          {role.soft_skills.length ? (
            role.soft_skills.slice(0, 3).map((skill) => (
              <div key={skill.label} className="flex items-center gap-3">
                <span className="w-[92px] shrink-0 truncate text-sm font-semibold text-[#0B0F1E]">{skill.label}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: palette.track }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(skill.score / 15) * 100}%`, background: palette.bar }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right text-xs font-semibold text-[#8A90B0]">{skill.score}/15</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#8A90B0]">Aucune cible définie</p>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <Link
            href={`/dashboard/entreprise/besoins-competences/metier/${encodeURIComponent(role.id)}`}
            className={cn("inline-flex items-center gap-1 font-semibold", palette.footer)}
          >
            Voir l’écart de l’équipe <ArrowUpRight className="h-4 w-4" />
          </Link>
          {role.created_at ? (
            <span className="text-xs text-[#8A90B0]">
              Modifié le {new Date(role.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AssignMetierPanel({
  role,
  roles,
  employees,
  onClose,
  onDone,
}: {
  role: MetierRole;
  roles: MetierRole[];
  employees: EntrepriseEmployee[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<"actuel" | "vise">("actuel");
  const [saving, setSaving] = useState(false);

  const teams = useMemo(
    () =>
      [...new Set(employees.map((e) => e.department?.trim()).filter(Boolean) as string[])].sort((a, b) =>
        a.localeCompare(b, "fr"),
      ),
    [employees],
  );

  const visible = employees.filter((e) => {
    const name = fullName(e).toLowerCase();
    if (query && !name.includes(query.toLowerCase()) && !fold(e.job_title ?? "").includes(fold(query))) return false;
    if (filter === "none") return !roles.some((r) => matchesRole(e.job_title, r.title));
    if (filter.startsWith("team:")) return e.department === filter.slice(5);
    return true;
  });

  const changing = employees.filter(
    (e) => selected.includes(e.id) && e.job_title && !matchesRole(e.job_title, role.title),
  );

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const save = async () => {
    if (!selected.length) return;
    setSaving(true);
    try {
      for (const id of selected) {
        const res = await fetch(`/api/dashboard/entreprise/employees/${id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ job_title: role.title, metier: role.title }),
        });
        if (!res.ok) {
          const json = (await res.json()) as { error?: string };
          throw new Error(json.error || "Assignation impossible");
        }
      }
      toast.success(
        mode === "vise"
          ? `Métier visé « ${role.title} » enregistré pour ${selected.length} collaborateur${selected.length > 1 ? "s" : ""}.`
          : `Métier assigné à ${selected.length} collaborateur${selected.length > 1 ? "s" : ""}.`,
      );
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Assignation impossible");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80]">
      <button type="button" className="absolute inset-0 bg-[#101A55]/35" aria-label="Fermer" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-white text-[#0B0F1E] shadow-2xl">
        <header className="bg-gradient-to-r from-[#7B5CFF] to-[#5B3FE8] px-5 py-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">Assigner le métier</p>
              <h2 className="mt-1 text-xl font-extrabold">{role.title}</h2>
            </div>
            <button type="button" onClick={onClose} className="rounded-full p-1 hover:bg-white/15" aria-label="Fermer">
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>
        <div className="border-b border-[#EEE] px-5 py-3">
          <label className="flex h-11 items-center gap-2 rounded-full border border-[#E6E4DE] bg-[#F7F7FB] px-3">
            <Search className="h-4 w-4 text-[#8A90B0]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un collaborateur"
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
          <div className="mt-3 flex gap-1 overflow-x-auto">
            {[
              { id: "all", label: "Tous" },
              { id: "none", label: `Sans métier · ${employees.filter((e) => !roles.some((r) => matchesRole(e.job_title, r.title))).length}` },
              ...teams.map((t) => ({ id: `team:${t}`, label: `Équipe ${t}` })),
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={cn(
                  "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold",
                  filter === chip.id ? "bg-[#EEE9FF] text-[#5B3FE8]" : "bg-[#F4F5FA] text-[#5B6380]",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <p className="mt-3 flex justify-between text-xs text-[#8A90B0]">
            <span>Sélectionner toute l’équipe</span>
            <span className="font-semibold text-[#7B5CFF]">{selected.length} sélectionné{selected.length > 1 ? "s" : ""}</span>
          </p>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {visible.map((person, i) => {
            const current = roles.find((r) => matchesRole(person.job_title, r.title))?.title ?? person.job_title;
            const checked = selected.includes(person.id);
            const already = matchesRole(person.job_title, role.title);
            return (
              <li key={person.id}>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5",
                    checked && "bg-[#F4F1FF]",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(person.id)}
                    className="h-4 w-4 accent-[#7B5CFF]"
                  />
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-extrabold text-white"
                    style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                  >
                    {initials(person)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold">{fullName(person)}</span>
                    <span className="block truncate text-xs text-[#8A90B0]">
                      {person.job_title || "Sans poste"}
                      {person.department ? ` · ${person.department}` : ""}
                    </span>
                  </span>
                  {already ? (
                    <span className="text-xs font-semibold text-[#22C38E]">{role.title} ✓</span>
                  ) : current ? (
                    <span className="text-xs font-semibold text-[#FF7A59]">{current}</span>
                  ) : (
                    <span className="text-xs text-[#8A90B0]">Sans métier</span>
                  )}
                </label>
              </li>
            );
          })}
        </ul>
        <div className="border-t border-[#EEE] px-5 py-4">
          {changing[0] ? (
            <p className="mb-3 rounded-2xl bg-[#FFF4E5] px-3 py-2 text-sm text-[#9A6700]">
              {fullName(changing[0])} passera de {changing[0].job_title} à {role.title}.
            </p>
          ) : null}
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A90B0]">Type d’assignation</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("actuel")}
              className={cn(
                "h-10 rounded-full border text-sm font-semibold",
                mode === "actuel" ? "border-[#0B0F1E] bg-white text-[#0B0F1E]" : "border-[#E6E4DE] text-[#8A90B0]",
              )}
            >
              Métier actuel
            </button>
            <button
              type="button"
              onClick={() => setMode("vise")}
              className={cn(
                "h-10 rounded-full border text-sm font-semibold",
                mode === "vise" ? "border-[#0B0F1E] bg-white text-[#0B0F1E]" : "border-[#E6E4DE] text-[#8A90B0]",
              )}
            >
              Métier visé (évolution)
            </button>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={onClose} className="h-12 flex-1 rounded-full border border-[#E6E4DE] text-sm font-semibold">
              Annuler
            </button>
            <button
              type="button"
              disabled={!selected.length || saving}
              onClick={() => void save()}
              className="h-12 flex-[1.4] rounded-full bg-[#0B0F1E] text-sm font-extrabold text-white disabled:opacity-40"
            >
              Assigner à {selected.length} collaborateur{selected.length > 1 ? "s" : ""}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
