"use client";

import { useEffect, useState } from "react";

type Feed = {
  id: string;
  label: string;
  importMode: "busy_only" | "full";
  enabled: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  host: string;
  urlMasked: string;
};

const field =
  "w-full rounded-xl border border-[#1E2747] bg-[#0D1328] px-3 py-2 text-sm text-[#EEF0F8] outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]";

export function ConnectedCalendarsPanel({ onClose, onSynced }: { onClose: () => void; onSynced: () => void }) {
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [defaultBusyOnly, setDefaultBusyOnly] = useState(true);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [mode, setMode] = useState<"busy_only" | "full">("full");
  const [help, setHelp] = useState(false);
  const [exportUrl, setExportUrl] = useState("");
  const [webcal, setWebcal] = useState("");
  const [hasToken, setHasToken] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function loadFeeds() {
    const response = await fetch("/api/super/agenda/feeds");
    if (!response.ok) return;
    const json = (await response.json()) as { feeds?: Feed[]; defaultBusyOnly?: boolean };
    setFeeds(json.feeds ?? []);
    setDefaultBusyOnly(Boolean(json.defaultBusyOnly));
    if (json.defaultBusyOnly) setMode("busy_only");
    else setMode("full");
  }

  useEffect(() => {
    void loadFeeds();
    const cached = sessionStorage.getItem("byound-agenda-feed-url");
    const cachedWeb = sessionStorage.getItem("byound-agenda-feed-webcal");
    if (cached) setExportUrl(cached);
    if (cachedWeb) setWebcal(cachedWeb);
    void fetch("/api/super/agenda/feeds/export")
      .then((response) => (response.ok ? response.json() : null))
      .then((json: { hasToken?: boolean } | null) => {
        setHasToken(Boolean(json?.hasToken));
        if (!json?.hasToken) {
          void fetch("/api/super/agenda/feeds/export", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ensure: true }),
          })
            .then((response) => (response.ok ? response.json() : null))
            .then((created: { url?: string; webcal?: string; hasToken?: boolean } | null) => {
              if (created?.url) {
                setExportUrl(created.url);
                setWebcal(created.webcal ?? "");
                sessionStorage.setItem("byound-agenda-feed-url", created.url);
                if (created.webcal) sessionStorage.setItem("byound-agenda-feed-webcal", created.webcal);
              }
              setHasToken(Boolean(created?.hasToken || created?.url));
            });
        }
      });
  }, []);

  async function addFeed() {
    setBusy("add");
    setError("");
    const response = await fetch("/api/super/agenda/feeds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, url, importMode: mode }),
    });
    const json = (await response.json().catch(() => ({}))) as { error?: string };
    setBusy("");
    if (!response.ok) {
      setError(json.error || "Ajout impossible");
      return;
    }
    setAdding(false);
    setLabel("");
    setUrl("");
    await loadFeeds();
    onSynced();
  }

  async function syncNow() {
    setBusy("sync");
    await fetch("/api/agenda/sync-feeds", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    setBusy("");
    await loadFeeds();
    onSynced();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-labelledby="connected-cals-title"
        className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl border border-[#1E2747] bg-[#111831] p-5"
        onClick={(click) => click.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="connected-cals-title" className="text-lg font-extrabold text-[#EEF0F8]">
            Agendas connectés
          </h2>
          <button type="button" onClick={onClose} className="text-[#8F98B8]" aria-label="Fermer">
            ×
          </button>
        </div>

        <p className="mt-3 text-[12px] leading-relaxed text-[#8F98B8]">
          Ce n’est pas une synchro live Google/Apple. L’import lit votre lien iCal toutes les 15 minutes (Google, Outlook ou
          iCloud → Byound). L’abonnement inverse affiche les rendez-vous Byound dans Google ou sur iPhone, sans écrire dans
          l’autre sens.
        </p>

        <section className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#EEF0F8]">Importer mes agendas</h3>
            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={busy === "sync"}
              className="text-sm font-semibold text-[#8B7BFF]"
            >
              Synchroniser maintenant
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {feeds.map((feed) => (
              <li key={feed.id} className="rounded-xl border border-[#1E2747] bg-[#0D1328] p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#EEF0F8]">{feed.label}</p>
                    <p className="text-[12px] text-[#8F98B8]">
                      {feed.urlMasked} · {feed.host} · {feed.importMode === "full" ? "Détails (équipe)" : "Plages sans titre"}
                    </p>
                    <button
                      type="button"
                      className="mt-1 text-[12px] font-semibold text-[#8B7BFF]"
                      onClick={() => {
                        void fetch(`/api/super/agenda/feeds/${feed.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ importMode: feed.importMode === "full" ? "busy_only" : "full" }),
                        })
                          .then(loadFeeds)
                          .then(onSynced);
                      }}
                    >
                      {feed.importMode === "full" ? "Passer en plages occupées" : "Afficher titre et lieu"}
                    </button>
                    <p className="text-[12px] text-[#8F98B8]">
                      {feed.lastSyncedAt
                        ? `Synchro ${new Date(feed.lastSyncedAt).toLocaleString("fr-FR")}`
                        : "Pas encore synchronisé"}
                    </p>
                    {feed.lastError ? (
                      <p className="text-[12px] text-[#FF6B7D]">
                        {feed.lastError}
                        {feed.lastError === "Aucun événement dans les 6 prochains mois"
                          ? " — la synchro a réussi, mais rien à afficher sur la période."
                          : ""}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={feed.enabled}
                      onClick={() => {
                        void fetch(`/api/super/agenda/feeds/${feed.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ enabled: !feed.enabled }),
                        }).then(loadFeeds);
                      }}
                      className="rounded-full px-2 py-1 text-[12px] font-semibold"
                      style={{ background: feed.enabled ? "#6BE39B33" : "#1E2747", color: feed.enabled ? "#6BE39B" : "#8F98B8" }}
                    >
                      {feed.enabled ? "Actif" : "Off"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void fetch(`/api/super/agenda/feeds/${feed.id}`, { method: "DELETE" }).then(loadFeeds).then(onSynced);
                      }}
                      className="text-[12px] text-[#FF6B7D]"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {adding ? (
            <div className="mt-3 space-y-2 rounded-xl border border-[#1E2747] p-3">
              <input className={field} placeholder="Libellé (Google perso, Outlook…)" value={label} onChange={(change) => setLabel(change.target.value)} />
              <input
                className={field}
                placeholder="https://calendar.google.com/calendar/ical/…/private-…/basic.ics"
                value={url}
                onChange={(change) => setUrl(change.target.value)}
                autoComplete="off"
              />
              <p className="text-[12px] text-[#8F98B8]">
                Pas le lien « Partager l’agenda ». Il faut l’adresse secrète iCal (elle finit par <span className="text-[#EEF0F8]">basic.ics</span>).
              </p>
              <label className="flex items-start gap-2 text-sm text-[#EEF0F8]">
                <input type="radio" checked={mode === "busy_only"} onChange={() => setMode("busy_only")} />
                Plages sans titre (l’équipe voit que vous êtes pris)
              </label>
              <label className="flex items-start gap-2 text-sm text-[#EEF0F8]">
                <input type="radio" checked={mode === "full"} onChange={() => setMode("full")} />
                Détails complets (titre et lieu visibles par l’équipe)
              </label>
              {defaultBusyOnly ? (
                <p className="text-[12px] text-[#8F98B8]">Pour Byound Care, le mode occupé est proposé par défaut.</p>
              ) : null}
              {error ? <p className="text-sm text-[#FF6B7D]">{error}</p> : null}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAdding(false)} className="text-sm text-[#8F98B8]">
                  Annuler
                </button>
                <button type="button" disabled={busy === "add"} onClick={() => void addFeed()} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#070C1C]">
                  Ajouter
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAdding(true)} className="mt-3 text-sm font-semibold text-[#8B7BFF]">
              + Ajouter un agenda
            </button>
          )}
          <button type="button" onClick={() => setHelp((value) => !value)} className="mt-3 block text-[12px] text-[#8F98B8]">
            {help ? "Masquer l’aide" : "Où trouver le lien iCal ?"}
          </button>
          {help ? (
            <ul className="mt-2 space-y-2 text-[12px] text-[#8F98B8]">
              <li>
                <strong className="text-[#EEF0F8]">Google Agenda</strong> : icône ⚙ Paramètres → Paramètres → dans la colonne de gauche, cliquez le nom de l’agenda → descendez jusqu’à{" "}
                <strong className="text-[#EEF0F8]">Intégrer l’agenda</strong> → copiez{" "}
                <strong className="text-[#EEF0F8]">Adresse secrète au format iCal</strong>. Le lien ressemble à{" "}
                <code className="text-[#C4BAFF]">…/ical/…/private-…/basic.ics</code>. Le bouton « Partager » ou un lien
                calendar.google.com/calendar/u/0 ne fonctionne pas.
              </li>
              <li>Outlook : Paramètres → Calendrier → Calendriers partagés → Publier un calendrier → lien ICS.</li>
              <li>iCloud : partager l’agenda en public, puis copier le lien webcal.</li>
            </ul>
          ) : null}
        </section>

        <section className="mt-6">
          <h3 className="text-sm font-extrabold text-[#EEF0F8]">Voir Byound dans mon agenda</h3>
          <p className="mt-2 rounded-xl border border-[#F2CF6B55] bg-[#F2CF6B14] p-3 text-[12px] text-[#F2CF6B]">
            Ce lien donne accès à votre agenda. Ne le partagez pas. En cas de doute, régénérez-le.
          </p>
          {exportUrl ? (
            <p className="mt-2 break-all rounded-xl bg-[#0D1328] p-2 text-[11px] text-[#8F98B8]">{exportUrl}</p>
          ) : hasToken ? (
            <p className="mt-2 text-[12px] text-[#8F98B8]">Un lien existe déjà. Régénérez-le pour l’afficher à nouveau.</p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full border border-[#3A4670] px-3 py-1.5 text-sm text-[#EEF0F8]"
              onClick={() => {
                if (exportUrl) void navigator.clipboard.writeText(exportUrl);
              }}
              disabled={!exportUrl}
            >
              Copier le lien d’abonnement
            </button>
            {webcal ? (
              <a href={webcal} className="rounded-full border border-[#3A4670] px-3 py-1.5 text-sm text-[#EEF0F8]">
                S’abonner sur iPhone / Mac
              </a>
            ) : null}
            <button
              type="button"
              className="rounded-full border border-[#FF6B7D55] px-3 py-1.5 text-sm text-[#FF6B7D]"
              onClick={() => {
                if (!window.confirm("L’ancien lien cessera de fonctionner. Continuer ?")) return;
                void fetch("/api/super/agenda/feeds/export", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ regenerate: true }),
                })
                  .then((response) => (response.ok ? response.json() : null))
                  .then((json: { url?: string; webcal?: string } | null) => {
                    if (!json?.url) return;
                    setExportUrl(json.url);
                    setWebcal(json.webcal ?? "");
                    sessionStorage.setItem("byound-agenda-feed-url", json.url);
                    if (json.webcal) sessionStorage.setItem("byound-agenda-feed-webcal", json.webcal);
                    setHasToken(true);
                  });
              }}
            >
              Régénérer le lien
            </button>
          </div>
          <p className="mt-3 text-[12px] text-[#8F98B8]">
            Google Agenda met parfois plusieurs heures à rafraîchir un abonnement. Sur iPhone ou Mac, c’est réglable (toutes les 15 min).
          </p>
        </section>
      </div>
    </div>
  );
}
