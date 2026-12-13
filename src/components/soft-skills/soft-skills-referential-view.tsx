import {
  SOFT_SKILL_FAMILIES,
  SOFT_SKILLS_REFERENTIAL,
  softSkillsByFamily,
} from "@/lib/soft-skills/referential";

export function SoftSkillsReferentialView({
  tone = "dark",
}: {
  tone?: "dark" | "light";
}) {
  const dark = tone === "dark";
  const kicker = dark ? "text-white/45" : "text-[#8B909A]";
  const title = dark ? "text-white" : "text-[#14151A]";
  const lead = dark ? "text-white/60" : "text-[#5C6370]";
  const card = dark
    ? "rounded-2xl border border-white/10 bg-white/[0.04] p-5"
    : "rounded-2xl bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.06)]";
  const muted = dark ? "text-white/50" : "text-[#5C6370]";
  const warn = dark ? "border-[#F2CF6B]/30 bg-[#F2CF6B]/10 text-[#F2CF6B]" : "border-amber-200 bg-amber-50 text-amber-900";

  return (
    <div className="space-y-10">
      <header className="max-w-3xl space-y-3">
        <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${kicker}`}>Référentiel</p>
        <h1 className={`text-3xl font-extrabold tracking-tight ${title}`}>Les 20 soft skills du diagnostic Byound</h1>
        <p className={`text-sm leading-relaxed ${lead}`}>
          Une définition commune pour chaque compétence évaluée, afin que collaborateurs, managers et équipe RH
          parlent de la même chose. Chaque compétence est présentée avec une définition courte, puis des
          comportements observables. Lorsque deux compétences sont proches, un encadré précise la frontière.
        </p>
      </header>

      {SOFT_SKILL_FAMILIES.map((family) => (
        <section key={family.id} className="space-y-4">
          <div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${kicker}`}>
              {family.number} · {family.title}
            </p>
            <p className={`mt-1 text-sm ${lead}`}>{family.lead}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {softSkillsByFamily(family.id).map((skill) => (
              <article key={skill.slug} id={skill.slug} className={card}>
                <p className={`text-[11px] font-semibold tabular-nums ${kicker}`}>
                  {String(skill.id).padStart(2, "0")}
                </p>
                <h2 className={`mt-1 text-lg font-semibold ${title}`}>{skill.title}</h2>
                <p className={`mt-2 text-sm leading-relaxed ${lead}`}>{skill.definition}</p>
                <p className={`mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] ${kicker}`}>
                  Concrètement, cela se voit quand la personne…
                </p>
                <ul className={`mt-2 list-disc space-y-1 pl-4 text-sm ${muted}`}>
                  {skill.examples.map((example) => (
                    <li key={example}>{example}</li>
                  ))}
                </ul>
                {skill.notToConfuse ? (
                  <p className={`mt-3 rounded-xl border px-3 py-2 text-sm leading-relaxed ${warn}`}>
                    À ne pas confondre — {skill.notToConfuse}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ))}
      <p className={`text-xs ${muted}`}>{SOFT_SKILLS_REFERENTIAL.length} compétences · document de référence Byound, décembre 2026.</p>
    </div>
  );
}
