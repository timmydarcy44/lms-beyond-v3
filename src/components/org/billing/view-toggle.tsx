"use client";

export function ViewToggle({
  value,
  onChange,
}: {
  value: "formation" | "documents";
  onChange: (next: "formation" | "documents") => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-white p-1" role="tablist" aria-label="Mode d’affichage">
      {(
        [
          ["formation", "Par formation"],
          ["documents", "Tous les documents"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className="rounded-full px-4 py-2 text-sm font-semibold"
          style={{
            background: value === id ? "#0E1230" : "transparent",
            color: value === id ? "#fff" : "#5B6380",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
