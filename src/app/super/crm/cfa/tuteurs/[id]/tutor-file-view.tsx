"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { TutorFilePayload } from "@/lib/cfa/load-tutor-file";

const TONE = {
  green: "bg-[#0E2A1D] text-[#6BE39B]",
  amber: "bg-[#3A2A0E] text-[#F2CF6B]",
  red: "bg-[#3A1420] text-[#FF8A9B]",
  gray: "bg-[#1A2340] text-[#9AA3BD]",
} as const;

const TASK_PILL: Record<string, string> = {
  a_valider: "bg-[#3A2A0E] text-[#F2CF6B]",
  a_signer: "bg-[#241C4A] text-[#B9AFFF]",
  a_venir: "bg-[#1A2340] text-[#9AA3BD]",
  fait: "bg-[#0E2A1D] text-[#6BE39B]",
};

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}

export function TutorFileView({ id }: { id: string }) {
  const [data, setData] = useState<TutorFilePayload | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [about, setAbout] = useState("");
  const [callNote, setCallNote] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [attachId, setAttachId] = useState("");
  const composeRef = useRef<HTMLTextAreaElement>(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    jobTitle: "",
    availability: "",
    preferredChannel: "",
    qualificationLevel: "",
    experienceYears: "",
  });

  async function load() {
    const response = await fetch(`/api/super-admin/crm/cfa/tutors/${id}`, { cache: "no-store" });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error || "Chargement impossible");
      return;
    }
    setData(json);
    setForm({
      firstName: json.tutor.firstName,
      lastName: json.tutor.lastName,
      phone: json.tutor.phone ?? "",
      jobTitle: json.tutor.jobTitle ?? "",
      availability: json.tutor.availability ?? "",
      preferredChannel: json.tutor.preferredChannel ?? "",
      qualificationLevel: json.tutor.qualificationLevel ?? "",
      experienceYears: json.tutor.experienceYears != null ? String(json.tutor.experienceYears) : "",
    });
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/super-admin/crm/cfa/tutors/${id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || "Action impossible");
        return;
      }
      setData(json);
      if (json.warning) setError(json.warning);
    } finally {
      setBusy(false);
    }
  }

  const history = useMemo(() => {
    if (!data) return [];
    const rows: Array<{ at: string; node: ReactNode }> = [];
    for (const item of data.messages) {
      rows.push({
        at: item.at,
        node: (
          <div className="flex gap-3">
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.fromTutor ? "bg-[#8DB8FF]" : "bg-[#6E5BFF]"}`} />
            <div>
              <p className="text-sm font-semibold text-[#F2F4FA]">{item.fromTutor ? `Message de ${data.tutor.firstName || "tuteur"}` : "Message Byound"}</p>
              <p className="text-sm text-[#C9D2E8]">{item.body.replace(/^\[alternant:[^\]]+\]\n/, "")}</p>
              <p className="mt-1 text-xs text-[#6C7593]">{formatWhen(item.at)}</p>
            </div>
          </div>
        ),
      });
    }
    for (const note of data.notes) {
      rows.push({
        at: note.at,
        node: (
          <div className="flex gap-3">
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${note.kind === "call" ? "bg-[#6BE39B]" : "bg-[#F2CF6B]"}`} />
            <div>
              <p className="text-sm font-semibold">
                {note.kind === "call" ? "Appel" : "Note interne"}
                {note.kind === "internal" ? <span className="ml-2 rounded-full bg-[#3A2A0E] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#F2CF6B]">Interne · non visible par le tuteur</span> : null}
              </p>
              <p className="text-sm text-[#C9D2E8]">{note.body}</p>
              <p className="mt-1 text-xs text-[#6C7593]">{note.authorName} · {formatWhen(note.at)}</p>
            </div>
          </div>
        ),
      });
    }
    return rows.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }, [data]);

  if (!data) {
    return (
      <main className="min-h-screen bg-[#0A0F1E] px-6 py-8 text-[#EEF1F8]">
        <Link href="/super/crm/cfa/tuteurs" className="text-sm text-[#AEB6CC]">‹ Tuteurs</Link>
        <p className="mt-4">{error || "Chargement…"}</p>
      </main>
    );
  }

  const tutor = data.tutor;
  const title = tutor.missingName ? tutor.email : tutor.displayName;

  return (
    <main className="min-h-screen bg-[#0A0F1E] px-4 py-6 text-[#EEF1F8] sm:px-6">
      <Link href="/super/crm/cfa/tuteurs" className="text-sm text-[#AEB6CC]">‹ Tuteurs</Link>
      {error ? <p className="mt-3 rounded-2xl border border-[#26304F] bg-[#111831] px-4 py-3 text-sm text-[#F2CF6B]">{error}</p> : null}

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#14836E] text-lg font-extrabold">{initials(title)}</span>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
            {tutor.missingName ? <p className="text-sm text-[#F2CF6B]">Nom manquant · l’e-mail est affiché à la place</p> : null}
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-[#1A2340] px-3 py-1 font-semibold">{tutor.roleLabel}</span>
              <span className="rounded-full bg-[#1A2340] px-3 py-1">{[tutor.companyName, tutor.jobTitle].filter(Boolean).join(" · ")}</span>
              <span className={`rounded-full px-3 py-1 font-semibold ${TONE[tutor.activity.tone]}`}>{tutor.activity.label}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {tutor.phone ? (
            <a href={`tel:${tutor.phone.replace(/\s/g, "")}`} className="inline-flex h-10 items-center rounded-full border border-[#26304F] px-4 text-sm font-semibold">Appeler</a>
          ) : (
            <span className="inline-flex h-10 items-center rounded-full border border-[#26304F] px-4 text-sm text-[#6C7593]">Appeler</span>
          )}
          {tutor.userId ? (
            <button
              type="button"
              className="h-10 rounded-full border border-[#26304F] px-4 text-sm font-semibold"
              onClick={() => {
                void fetch("/api/super/learner-preview", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ userId: tutor.userId, space: "tuteur" }),
                }).then(async (response) => {
                  const json = await response.json();
                  if (!response.ok) {
                    setError(json.error || "Ouverture impossible");
                    return;
                  }
                  window.location.href = json.href || "/dashboard/tuteur";
                });
              }}
            >
              Voir son espace →
            </button>
          ) : null}
          <button type="button" className="h-10 rounded-full bg-[#6E5BFF] px-4 text-sm font-extrabold text-white" onClick={() => composeRef.current?.focus()}>
            Écrire
          </button>
        </div>
      </header>

      {data.lateTaskCount > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#5A4510] bg-[#2A220E] px-4 py-3">
          <p className="text-sm text-[#F2CF6B]">
            {data.lateTaskCount} action{data.lateTaskCount > 1 ? "s" : ""} en attente chez {tutor.firstName || "ce tuteur"} depuis plus de 7 jours.
          </p>
          <button type="button" disabled={busy} className="h-9 rounded-full bg-[#F2CF6B] px-4 text-sm font-extrabold text-[#2A1F06]" onClick={() => void act("remind")}>
            Relancer {tutor.firstName || "le tuteur"}
          </button>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 min-[1100px]:grid-cols-2">
        <section className="rounded-[24px] border border-[#1A2340] bg-[#111831] p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold">{tutor.roleLabel}</h2>
              <p className="text-xs text-[#6C7593]">Ce que Byound doit savoir pour l’alternance</p>
            </div>
            <button type="button" className="text-xs font-semibold text-[#AEB6CC]" onClick={() => setEditing((v) => !v)}>
              {editing ? "Fermer" : "Modifier"}
            </button>
          </div>
          {editing ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(["firstName", "lastName", "phone", "jobTitle", "availability", "preferredChannel", "qualificationLevel", "experienceYears"] as const).map((key) => (
                <label key={key} className="text-xs text-[#AEB6CC]">
                  {key}
                  <input
                    value={form[key]}
                    onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
                    className="mt-1 h-10 w-full rounded-xl border border-[#26304F] bg-[#0B1122] px-3 text-sm"
                  />
                </label>
              ))}
              <button
                type="button"
                disabled={busy}
                className="h-10 rounded-full bg-[#6E5BFF] text-sm font-extrabold text-white sm:col-span-2"
                onClick={() => {
                  setBusy(true);
                  void fetch(`/api/super-admin/crm/cfa/tutors/${id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      ...form,
                      experienceYears: form.experienceYears ? Number(form.experienceYears) : null,
                    }),
                  }).then(async (response) => {
                    const json = await response.json();
                    setBusy(false);
                    if (!response.ok) {
                      setError(json.error || "Enregistrement impossible");
                      return;
                    }
                    setData(json);
                    setEditing(false);
                  });
                }}
              >
                Enregistrer
              </button>
            </div>
          ) : (
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-[#6C7593]">E-mail</dt><dd>{tutor.email}</dd></div>
              <div><dt className="text-xs text-[#6C7593]">Téléphone</dt><dd>{tutor.phone || "—"}</dd></div>
              <div><dt className="text-xs text-[#6C7593]">Poste</dt><dd>{tutor.jobTitle || "—"}</dd></div>
              <div>
                <dt className="text-xs text-[#6C7593]">Entreprise</dt>
                <dd>
                  {tutor.companyId ? (
                    <Link href={`/super/cfa/entreprises/${tutor.companyId}`} className="text-[#8DB8FF] hover:underline">{tutor.companyName}</Link>
                  ) : (
                    tutor.companyName || "—"
                  )}
                </dd>
              </div>
              <div><dt className="text-xs text-[#6C7593]">Disponibilités</dt><dd>{tutor.availability || "—"}</dd></div>
              <div><dt className="text-xs text-[#6C7593]">Canal préféré</dt><dd>{tutor.preferredChannel || "—"}</dd></div>
            </dl>
          )}
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex items-center justify-between rounded-2xl border border-[#1A2340] bg-[#0B1122] px-3 py-2">
              <span>Conditions de maître d’apprentissage{tutor.qualificationLevel ? ` · ${tutor.qualificationLevel}` : ""}{tutor.experienceYears != null ? ` · ${tutor.experienceYears} ans` : ""}</span>
              <button type="button" className="text-xs font-extrabold text-[#5EDCC3]" onClick={() => void fetch(`/api/super-admin/crm/cfa/tutors/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conditionsVerified: !tutor.conditionsVerifiedAt }) }).then(async (r) => setData(await r.json()))}>
                {tutor.conditionsVerifiedAt ? "Vérifiées" : "À vérifier"}
              </button>
            </li>
            <li className="flex items-center justify-between rounded-2xl border border-[#1A2340] bg-[#0B1122] px-3 py-2">
              <span>Formation tuteur Byound{tutor.tutorTrainingCompletedAt ? ` · suivie le ${new Date(tutor.tutorTrainingCompletedAt).toLocaleDateString("fr-FR")}` : ""}</span>
              <Link href="/dashboard/tuteur/ressources" className="text-xs font-extrabold text-[#5EDCC3]">{tutor.tutorTrainingCompletedAt ? "Faite" : "À suivre"}</Link>
            </li>
            <li className="flex items-center justify-between rounded-2xl border border-[#1A2340] bg-[#0B1122] px-3 py-2">
              <span>Apprentis suivis</span>
              <span className={`text-xs font-extrabold ${tutor.apprenticeCount >= 2 ? "text-[#F2CF6B]" : "text-[#5EDCC3]"}`}>{tutor.apprenticeCount} sur 2</span>
            </li>
          </ul>
        </section>

        <section className="rounded-[24px] border border-[#1A2340] bg-[#111831] p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold">Ses alternants</h2>
              <p className="text-xs text-[#6C7593]">Ce que le tuteur voit sur son espace</p>
            </div>
            <select value={attachId} onChange={(event) => setAttachId(event.target.value)} className="h-9 max-w-[220px] rounded-full border border-[#26304F] bg-[#0B1122] px-3 text-xs">
              <option value="">Rattacher un apprenti</option>
              {data.attachable.map((item) => (
                <option key={item.applicationId} value={item.applicationId}>{item.name}</option>
              ))}
            </select>
          </div>
          {attachId ? (
            <button type="button" disabled={busy} className="mt-2 h-9 rounded-full bg-[#5EDCC3] px-3 text-xs font-extrabold text-[#062816]" onClick={() => { void act("attach", { applicationId: attachId }); setAttachId(""); }}>
              Confirmer le rattachement
            </button>
          ) : null}
          <div className="mt-4 space-y-3">
            {data.apprentices.length === 0 ? <p className="text-sm text-[#9AA3BD]">Aucun alternant rattaché.</p> : null}
            {data.apprentices.map((apprentice) => (
              <div key={apprentice.applicationId ?? apprentice.learnerId} className="rounded-2xl border border-[#1A2340] bg-[#0B1122] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-[#2F6FD6] text-xs font-extrabold">{initials(apprentice.name)}</span>
                    <div>
                      <p className="font-extrabold">{apprentice.name}</p>
                      <p className="text-xs text-[#9AA3BD]">{apprentice.formation}{apprentice.contractStart ? ` · ${apprentice.contractStart}` : ""}{apprentice.contractEnd ? ` au ${apprentice.contractEnd}` : ""}</p>
                    </div>
                  </div>
                  {apprentice.applicationId ? (
                    <Link href={`/super/crm/cfa/apprenants/${apprentice.applicationId}`} className="text-xs font-semibold text-[#8DB8FF]">Fiche apprenti →</Link>
                  ) : null}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-xl bg-[#111831] p-2"><p className="text-[#6C7593]">Période</p><p className="font-semibold">{apprentice.place === "ecole" ? "École" : apprentice.place === "entreprise" ? "Entreprise" : "—"}</p></div>
                  <div className="rounded-xl bg-[#111831] p-2"><p className="text-[#6C7593]">Progression</p><p className="font-semibold">{apprentice.schoolProgress != null ? `${apprentice.schoolProgress} %` : "—"}</p></div>
                  <div className="rounded-xl bg-[#111831] p-2"><p className="text-[#6C7593]">Missions</p><p className="font-semibold">{apprentice.missionsValidated}/{apprentice.missionsTotal}</p></div>
                  <div className="rounded-xl bg-[#111831] p-2"><p className="text-[#6C7593]">Absences NJ</p><p className="font-semibold">{apprentice.unjustifiedAbsences}</p></div>
                </div>
                <p className="mt-2 text-xs text-[#6C7593]">Prochaine période à l’école : {apprentice.nextSchoolPeriod || "—"} · Référent : {apprentice.schoolReferent || "—"}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[24px] border border-[#1A2340] bg-[#111831] p-5">
          <h2 className="text-sm font-extrabold">Sur son espace tuteur</h2>
          <p className="text-xs text-[#6C7593]">Les mêmes tâches que dans son tableau de bord</p>
          <ol className="mt-4 space-y-2">
            {data.tasks.length === 0 ? <p className="text-sm text-[#9AA3BD]">Aucune tâche en cours.</p> : null}
            {data.tasks.map((task) => (
              <li key={task.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#1A2340] bg-[#0B1122] px-3 py-3">
                <div>
                  <p className="text-sm font-extrabold">{task.title}</p>
                  <p className="text-xs text-[#9AA3BD]">{task.context}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${TASK_PILL[task.status]}`}>
                    {task.status === "a_valider" ? "À valider" : task.status === "a_signer" ? "À signer" : task.status === "fait" ? "Fait" : "À venir"}
                  </span>
                  {task.status !== "fait" && task.canRemind ? (
                    <button type="button" disabled={busy} className="text-xs font-semibold text-[#AEB6CC]" onClick={() => void act("remind", { taskIds: [task.id] })}>
                      Relancer
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-[24px] border border-[#1A2340] bg-[#111831] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold">Échanges avec {tutor.firstName || "le tuteur"}</h2>
            <button type="button" className="text-xs font-semibold text-[#AEB6CC]" onClick={() => { const text = window.prompt("Résumé de l’appel"); if (text) void act("call", { body: text }); }}>
              Noter un appel
            </button>
          </div>
          <textarea
            ref={composeRef}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={`Écrire à ${tutor.firstName || "Sophie"}… (elle le reçoit sur son espace tuteur et par e-mail)`}
            className="mt-3 w-full rounded-2xl border border-[#26304F] bg-[#0B1122] p-3 text-sm"
            rows={3}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select value={about} onChange={(event) => setAbout(event.target.value)} className="h-9 rounded-full border border-[#26304F] bg-[#0B1122] px-3 text-xs">
              <option value="">À propos de…</option>
              {data.apprentices.map((item) => (
                <option key={item.learnerId ?? item.applicationId} value={item.learnerId ?? ""}>{item.name}</option>
              ))}
            </select>
            <button type="button" disabled={busy || !message.trim()} className="ml-auto h-9 rounded-full bg-white px-4 text-sm font-extrabold text-[#0A0F1E]" onClick={() => { void act("message", { body: message, aboutLearnerId: about || null }); setMessage(""); }}>
              Envoyer
            </button>
          </div>
          {data.nextAppointment ? (
            <div className="mt-4 rounded-2xl border border-[#1A2340] bg-[#0B1122] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8DB8FF]">{formatWhen(data.nextAppointment.startsAt)}</p>
              <p className="font-extrabold">{data.nextAppointment.title}</p>
              <p className="text-xs text-[#9AA3BD]">{data.nextAppointment.participants}{data.nextAppointment.location ? ` · ${data.nextAppointment.location}` : ""}</p>
            </div>
          ) : null}
          <div className="mt-4 space-y-4">{history.map((item, index) => <div key={index}>{item.node}</div>)}</div>
          <div className="mt-4 border-t border-[#1A2340] pt-3">
            <textarea value={internalNote} onChange={(event) => setInternalNote(event.target.value)} placeholder="Note interne Byound…" className="w-full rounded-2xl border border-[#26304F] bg-[#0B1122] p-3 text-sm" rows={2} />
            <button type="button" disabled={busy || !internalNote.trim()} className="mt-2 text-xs font-semibold text-[#F2CF6B]" onClick={() => { void act("note", { body: internalNote }); setInternalNote(""); }}>
              Enregistrer en interne (invisible pour le tuteur)
            </button>
            <input value={callNote} onChange={(event) => setCallNote(event.target.value)} className="hidden" />
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-[24px] border border-[#1A2340] bg-[#111831] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Documents</h2>
          <label className="cursor-pointer text-xs font-semibold text-[#AEB6CC]">
            + Ajouter
            <input
              type="file"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const body = new FormData();
                body.set("file", file);
                body.set("title", file.name);
                body.set("kind", "other");
                setBusy(true);
                void fetch(`/api/super-admin/crm/cfa/tutors/${id}/documents`, { method: "POST", body })
                  .then(async (response) => {
                    const json = await response.json();
                    setBusy(false);
                    if (!response.ok) {
                      setError(json.error || "Upload impossible");
                      return;
                    }
                    setData(json);
                  });
              }}
            />
          </label>
        </div>
        <ul className="mt-3 space-y-2">
          {data.documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between rounded-2xl border border-[#1A2340] bg-[#0B1122] px-3 py-2 text-sm">
              <span>
                {doc.title}
                {doc.statusLabel ? <span className="ml-2 text-xs text-[#6C7593]">{doc.statusLabel}</span> : null}
                {doc.openedAt ? <span className="ml-2 text-xs text-[#5EDCC3]">Ouvert {formatWhen(doc.openedAt)}</span> : null}
              </span>
              {doc.url ? (
                <a href={doc.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#8DB8FF]">Ouvrir</a>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
