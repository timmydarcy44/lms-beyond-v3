"use client";

import { useEffect, useRef } from "react";
import { ArrowUp, Sparkles, X } from "lucide-react";

export type CoachChatMessage = { role: "assistant" | "user"; content: string };

export function FormationStudioCoach({
  open,
  title,
  canChat,
  messages,
  draft,
  busy,
  onDraftChange,
  onClose,
  onSend,
}: {
  open: boolean;
  title: string;
  canChat: boolean;
  messages: CoachChatMessage[];
  draft: string;
  busy: boolean;
  onDraftChange: (value: string) => void;
  onClose: () => void;
  onSend: () => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, messages, busy]);

  if (!open) return null;

  return (
    <div className="formation-studio__sheet" role="dialog" aria-modal="true" aria-label="Coach">
      <button type="button" className="formation-studio__sheet-backdrop" aria-label="Fermer" onClick={onClose} />
      <div className="formation-studio__sheet-panel formation-studio__coach">
        <header className="formation-studio__coach-head">
          <span className="formation-studio__coach-mark" aria-hidden>
            <Sparkles size={16} strokeWidth={2} />
          </span>
          <div>
            <p className="formation-studio__coach-kicker">Coach</p>
            <h2>Discussion</h2>
            <p className="formation-studio__coach-sub">{title}</p>
          </div>
          <button type="button" className="formation-studio__coach-close" aria-label="Fermer" onClick={onClose}>
            <X size={18} strokeWidth={2} />
          </button>
        </header>

        <div className="formation-studio__coach-thread">
          {!canChat ? (
            <p className="formation-studio__coach-empty">
              Lisez d’abord un sous-chapitre. On en discute ensuite, uniquement sur ce que vous avez déjà vu.
            </p>
          ) : null}
          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={
                message.role === "user"
                  ? "formation-studio__coach-row formation-studio__coach-row--me"
                  : "formation-studio__coach-row"
              }
            >
              <p className="formation-studio__coach-bubble">{message.content}</p>
            </div>
          ))}
          {busy ? (
            <div className="formation-studio__coach-row">
              <p className="formation-studio__coach-bubble formation-studio__coach-bubble--typing" aria-label="Le coach écrit">
                <span />
                <span />
                <span />
              </p>
            </div>
          ) : null}
          <div ref={endRef} />
        </div>

        <form
          className="formation-studio__coach-composer"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canChat || busy || !draft.trim()) return;
            onSend();
          }}
        >
          <input
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            placeholder={canChat ? "Votre message" : "Lisez un chapitre pour discuter"}
            aria-label="Votre message"
            disabled={!canChat || busy}
          />
          <button type="submit" aria-label="Envoyer" disabled={!canChat || busy || !draft.trim()}>
            <ArrowUp size={18} strokeWidth={2.4} />
          </button>
        </form>
      </div>
    </div>
  );
}
