"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PULSE_FIXED_QUESTIONS } from "@/lib/pulse/questions";
import { employeeStreakMessage } from "@/lib/pulse/insights";
import { SALARIE_PAGE_KICKER, SALARIE_PAGE_LEAD, SALARIE_PAGE_SHELL, SALARIE_PAGE_TITLE } from "@/lib/salarie/connect-nav";

type HistoryRow = {
  week?: string;
  mood?: number;
  energy?: number;
  workload?: number;
  support?: number;
  recognition?: number;
};

type Me = {
  enabled?: boolean;
  cseConfirmed?: boolean;
  windowOpen?: boolean;
  hasAnswered?: boolean;
  preview?: boolean;
  remindersEnabled?: boolean;
  rotating?: { key: string; prompt: string };
  history?: HistoryRow[];
};

const SCALE = [1, 2, 3, 4, 5] as const;

export function SalariePulsePage() {
  const search = useSearchParams();
  const presetMood = Number(search.get("mood"));
  const [me, setMe] = useState<Me | null>(null);
  const [mood, setMood] = useState<number | null>(Number.isInteger(presetMood) ? presetMood : null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [workload, setWorkload] = useState<number | null>(null);
  const [support, setSupport] = useState<number | null>(null);
  const [recognition, setRecognition] = useState<number | null>(null);
  const [rotatingValue, setRotatingValue] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [managerMessage, setManagerMessage] = useState("");
  const [managerOpen, setManagerOpen] = useState(false);

  useEffect(() => {
    void fetch("/api/pulse/me", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(setMe)
      .catch(() => setMe({}));
  }, []);

  const formOpen = Boolean(me?.enabled && me?.cseConfirmed && me?.windowOpen && !me?.hasAnswered && !thanks);
  const streak = useMemo(() => employeeStreakMessage(me?.history ?? []), [me?.history]);

  async function save() {
    if (![mood, energy, workload, support, recognition].every((v) => v != null)) return;
    setSaving(true);
    const res = await fetch("/api/pulse/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mood,
        energy,
        workload,
        support,
        recognition,
        rotatingKey: me?.rotating?.key ?? null,
        rotatingValue,
        note,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setThanks(true);
      window.setTimeout(() => setMe((current) => ({ ...current, hasAnswered: true })), 2000);
    }
  }

  return (
    <div className={SALARIE_PAGE_SHELL}>
      <p className={SALARIE_PAGE_KICKER}>Pulse</p>
      <h1 className={SALARIE_PAGE_TITLE}>Comment allez-vous ?</h1>
      <p className={SALARIE_PAGE_LEAD}>Un point rapide chaque semaine, pour vous. Personne d’autre ne voit vos réponses.</p>

      <div className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section className="rounded-[28px] border border-white/[0.08] bg-[#12183A] p-6">
            {formOpen ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-extrabold text-white">Votre check-in de la semaine</h2>
                  <span className="text-xs font-semibold text-[#8EE0B5]">🔒 Visible par vous seul</span>
                </div>
                <p className="mt-4 text-sm text-white/70">{PULSE_FIXED_QUESTIONS[0].prompt}</p>
                <p className="mt-1 text-lg font-bold text-white">Dans l’ensemble, votre semaine ?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {PULSE_FIXED_QUESTIONS[0].faces.map((face) => (
                    <button
                      key={face.value}
                      type="button"
                      onClick={() => setMood(face.value)}
                      className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border ${mood === face.value ? "border-[#8EE0B5] bg-[#8EE0B5]/15" : "border-white/10 bg-white/5"}`}
                    >
                      <span className="text-2xl">{face.emoji}</span>
                      <span className="text-[10px] text-white/60">{face.label}</span>
                    </button>
                  ))}
                </div>
                <ScaleBlock question={PULSE_FIXED_QUESTIONS[1]} value={energy} onChange={setEnergy} />
                <ScaleBlock question={PULSE_FIXED_QUESTIONS[2]} value={workload} onChange={setWorkload} />
                <ScaleBlock question={PULSE_FIXED_QUESTIONS[3]} value={support} onChange={setSupport} />
                <ScaleBlock question={PULSE_FIXED_QUESTIONS[4]} value={recognition} onChange={setRecognition} />
                {me?.rotating ? (
                  <ScaleBlock
                    question={{ prompt: me.rotating.prompt, low: "Pas du tout", high: "Tout à fait" }}
                    value={rotatingValue}
                    onChange={setRotatingValue}
                    optional
                  />
                ) : null}
                <label className="mt-5 block text-sm text-white/70">
                  Vous pouvez aussi écrire une note pour vous. Elle n’est jamais partagée.
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={3}
                    className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none"
                  />
                </label>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void save()}
                  className="mt-4 h-11 rounded-full bg-white px-5 text-sm font-extrabold text-[#07080B]"
                >
                  Enregistrer
                </button>
              </>
            ) : (
              <div className="py-8 text-center">
                <p className="text-xl font-extrabold text-white">
                  {thanks
                    ? "Merci, à lundi prochain"
                    : !me?.enabled
                      ? "Pulse n’est pas encore ouvert"
                      : !me?.cseConfirmed
                        ? "Pulse arrive"
                        : me?.hasAnswered
                          ? "Merci, à lundi prochain"
                          : "Prochain check-in lundi"}
                </p>
                <p className="mt-2 text-sm text-white/55">
                  {!me?.enabled
                    ? "Votre organisation n’a pas encore activé le check-in hebdomadaire."
                    : !me?.cseConfirmed
                      ? "Le check-in s’ouvrira dès que votre organisation aura confirmé le lancement. Répondre restera facultatif."
                      : "Répondre est facultatif. Pas de série, pas de compteur."}
                </p>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-[28px] border border-white/[0.08] bg-[#12183A] p-5">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-white/70">Vos 8 dernières semaines</h2>
            <div className="mt-4 flex h-28 items-end gap-2">
              {(me?.history ?? []).slice(0, 8).reverse().map((row, index) => {
                const h = Math.max(18, ((row.mood ?? 0) / 5) * 100);
                const color = (row.mood ?? 0) <= 2 ? "#E8A54B" : (row.mood ?? 0) >= 4 ? "#3DDC97" : "#6E5BFF";
                return <div key={row.week ?? index} className="flex-1 rounded-t-md" style={{ height: `${h}%`, background: color }} />;
              })}
            </div>
            {streak ? <p className="mt-3 text-sm text-[#F4D38A]">{streak}</p> : null}
          </section>
          <section className="rounded-[28px] border border-white/[0.08] bg-[#12183A] p-5">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-white/70">Besoin d’en parler ?</h2>
            <a href="/dashboard/salarie/accompagnement" className="mt-3 block rounded-2xl bg-white/5 px-4 py-3 text-sm text-white">
              Parler à un professionnel
              <span className="mt-1 block text-xs text-white/50">Écoute confidentielle, hors de votre entreprise</span>
            </a>
            <button
              type="button"
              onClick={() => setManagerOpen((open) => !open)}
              className="mt-2 w-full rounded-2xl bg-white/5 px-4 py-3 text-left text-sm text-white"
            >
              Demander un échange à votre manager
              <span className="mt-1 block text-xs text-white/50">C’est vous qui choisissez d’envoyer la demande. Ce n’est pas anonyme.</span>
            </button>
            {managerOpen ? (
              <div className="mt-2 space-y-2">
                <textarea
                  value={managerMessage}
                  onChange={(event) => setManagerMessage(event.target.value)}
                  placeholder="Message envoyé à votre nom"
                  className="w-full rounded-2xl border border-white/10 bg-black/20 p-3 text-sm text-white"
                  rows={3}
                />
                <button
                  type="button"
                  className="h-10 rounded-full bg-white px-4 text-sm font-bold text-[#07080B]"
                  onClick={() => {
                    void fetch("/api/pulse/talk-manager", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ message: managerMessage }),
                    }).then(() => setManagerOpen(false));
                  }}
                >
                  Envoyer à mon nom
                </button>
              </div>
            ) : null}
            <Link href="/dashboard/salarie/formations" className="mt-2 block rounded-2xl bg-white/5 px-4 py-3 text-sm text-white">
              Ressources
              <span className="mt-1 block text-xs text-white/50">Gérer sa charge, dire non, déconnecter</span>
            </Link>
          </section>
          <section className="rounded-[28px] border border-white/[0.08] bg-[#12183A] p-5">
            <p className="text-sm font-extrabold text-white">Ce que voit votre entreprise</p>
            <p className="mt-2 text-sm text-white/60">
              Uniquement la température globale de l’équipe, calculée sur au moins 5 personnes. Jamais vos réponses, jamais votre nom, jamais vos notes.
            </p>
            <Link href="/dashboard/salarie/pulse/confidentialite" className="mt-3 inline-flex text-sm font-semibold text-[#C9C2FF]">
              En savoir plus →
            </Link>
            <button
              type="button"
              className="mt-4 block text-xs text-white/40 underline"
              onClick={() => void fetch("/api/pulse/history", { method: "DELETE", credentials: "include" }).then(() => setMe((c) => ({ ...c, history: [] })))}
            >
              Supprimer mon historique
            </button>
            <button
              type="button"
              className="mt-2 block text-xs text-white/40 underline"
              onClick={() =>
                void fetch("/api/pulse/reminders", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ enabled: me?.remindersEnabled === false }),
                }).then(() => setMe((c) => ({ ...c, remindersEnabled: c?.remindersEnabled === false })))
              }
            >
              {me?.remindersEnabled === false ? "Réactiver les rappels" : "Ne plus recevoir de rappel"}
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}

function ScaleBlock({
  question,
  value,
  onChange,
  optional,
}: {
  question: { prompt: string; low: string; high: string };
  value: number | null;
  onChange: (value: number) => void;
  optional?: boolean;
}) {
  return (
    <div className="mt-5 rounded-2xl bg-white/5 p-4">
      <p className="text-sm font-bold text-white">
        {question.prompt}
        {optional ? <span className="ml-2 text-xs font-normal text-white/40">facultatif</span> : null}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        {SCALE.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${value === n ? "bg-[#8EE0B5] text-[#072015]" : "bg-white/10 text-white"}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-white/45">
        <span>{question.low}</span>
        <span>{question.high}</span>
      </div>
    </div>
  );
}
