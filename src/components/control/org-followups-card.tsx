"use client";

import { useEffect, useState } from "react";

type Followup = {
  id: string;
  entry_kind: "note" | "action";
  body: string;
  due_date: string | null;
  created_at: string;
};

export function OrgFollowupsCard({ orgId }: { orgId: string }) {
  const [items, setItems] = useState<Followup[]>([]);
  const [kind, setKind] = useState<"note" | "action">("note");
  const [body, setBody] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");

  async function load() {
    const res = await fetch(`/api/super/comptes-clients/${orgId}/followups`);
    const json = (await res.json().catch(() => ({}))) as { followups?: Followup[] };
    setItems(json.followups ?? []);
  }

  useEffect(() => {
    void load();
  }, [orgId]);

  async function submit() {
    if (!body.trim()) return;
    if (kind === "action" && !dueDate) {
      setStatus("error");
      return;
    }
    setStatus("saving");
    const res = await fetch(`/api/super/comptes-clients/${orgId}/followups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entry_kind: kind, body: body.trim(), due_date: kind === "action" ? dueDate : null }),
    });
    if (!res.ok) {
      setStatus("error");
      return;
    }
    setBody("");
    setDueDate("");
    setStatus("idle");
    await load();
  }

  return (
    <section className="rounded-[24px] border border-[#1A2340] bg-[#15182A] p-5">
      <h2 className="font-extrabold text-white">Suivi</h2>
      <p className="mt-1 text-[12px] text-[#9AA3BD]">
        Une note est un pense-bête, sans rappel. Une action a une date : notification sur la plateforme et mail la
        veille et le jour même.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setKind("note")}
          className="rounded-full px-3 py-1.5 text-sm font-semibold"
          style={{ background: kind === "note" ? "#F2CF6B" : "#1A2340", color: kind === "note" ? "#3A2800" : "#C9D2E8" }}
        >
          Note
        </button>
        <button
          type="button"
          onClick={() => setKind("action")}
          className="rounded-full px-3 py-1.5 text-sm font-semibold"
          style={{ background: kind === "action" ? "#6E5BFF" : "#1A2340", color: "#fff" }}
        >
          Action
        </button>
      </div>
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={kind === "note" ? "Note pour plus tard…" : "Action à mettre en place…"}
        className="mt-3 min-h-20 w-full resize-y bg-transparent text-sm text-[#F2F4FA] outline-none placeholder:text-[#6C7593]"
      />
      {kind === "action" ? (
        <input
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          className="mt-2 h-10 rounded-xl border border-[#26304F] bg-[#0B1122] px-3 text-sm text-white"
        />
      ) : null}
      <button
        type="button"
        onClick={() => void submit()}
        className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0E1230]"
      >
        {status === "saving" ? "Enregistrement…" : "Ajouter"}
      </button>
      {status === "error" ? (
        <p className="mt-2 text-xs text-[#FF8A9B]">
          {kind === "action" && !dueDate ? "Choisissez une date pour l’action." : "Enregistrement impossible."}
        </p>
      ) : null}
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="rounded-2xl px-3 py-2 text-sm"
            style={{
              background: item.entry_kind === "note" ? "#3A3118" : "#0B1122",
              color: item.entry_kind === "note" ? "#F2CF6B" : "#F2F4FA",
            }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
              {item.entry_kind === "note"
                ? "Note · aucun rappel"
                : `Action${item.due_date ? ` · ${item.due_date}` : ""} · rappel J-1 et J`}
            </p>
            <p className="mt-1 text-white">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
