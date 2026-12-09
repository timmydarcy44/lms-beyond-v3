"use client";

import {
  EXPERT_DAY_RATE_EUR,
  EXPERT_DAY_RATE_STEP_EUR,
  EXPERT_MAX_DAY_RATE_EUR,
  EXPERT_MIN_DAY_RATE_EUR,
  clampProposalDayRate,
  priceFromDays,
} from "@/lib/expert/proposal-program";

export function ProposalDayRateSlider({
  days,
  dayRate,
  onChange,
  disabled,
}: {
  days: number;
  dayRate: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}) {
  const set = (value: number) => onChange(clampProposalDayRate(value));
  const total = priceFromDays(days, dayRate);

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-white">Tarif journalier</p>
      <p className="text-xs text-white/45">
        Entre {EXPERT_MIN_DAY_RATE_EUR.toLocaleString("fr-FR")} et {EXPERT_MAX_DAY_RATE_EUR.toLocaleString("fr-FR")} € HT /
        jour. Préconisé : {EXPERT_DAY_RATE_EUR.toLocaleString("fr-FR")} € HT.
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Baisser le tarif"
          disabled={disabled || dayRate <= EXPERT_MIN_DAY_RATE_EUR}
          onClick={() => set(dayRate - EXPERT_DAY_RATE_STEP_EUR)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg font-bold text-white disabled:opacity-40"
        >
          −
        </button>
        <input
          type="range"
          min={EXPERT_MIN_DAY_RATE_EUR}
          max={EXPERT_MAX_DAY_RATE_EUR}
          step={EXPERT_DAY_RATE_STEP_EUR}
          value={dayRate}
          disabled={disabled}
          aria-label="Tarif journalier HT"
          onChange={(event) => set(Number(event.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#7C83FF] disabled:cursor-not-allowed"
        />
        <button
          type="button"
          aria-label="Augmenter le tarif"
          disabled={disabled || dayRate >= EXPERT_MAX_DAY_RATE_EUR}
          onClick={() => set(dayRate + EXPERT_DAY_RATE_STEP_EUR)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg font-bold text-white disabled:opacity-40"
        >
          +
        </button>
      </div>
      <p className="text-sm font-semibold text-white">
        {dayRate.toLocaleString("fr-FR")} € HT / jour · {total.toLocaleString("fr-FR")} € HT pour {days} jour
        {days > 1 ? "s" : ""}
      </p>
    </div>
  );
}
