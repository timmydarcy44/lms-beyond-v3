/** k = 5 + protection par soustraction. Aucune moyenne si n < k. */

export const PULSE_K = 5;

export const PULSE_DIMENSIONS = ["mood", "energy", "workload", "support", "recognition"] as const;
export type PulseDimension = (typeof PULSE_DIMENSIONS)[number];

export type PulseBucket = {
  key: string;
  n: number;
  sums: Partial<Record<PulseDimension, number>>;
  label?: string;
};

export type PulseBucketOut = {
  key: string;
  label?: string;
  n: number;
  suppressed: true;
} | {
  key: string;
  label?: string;
  n: number;
  suppressed: false;
  means: Record<PulseDimension, number | null>;
};

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function meansFromBucket(bucket: PulseBucket): Record<PulseDimension, number | null> {
  const out = {} as Record<PulseDimension, number | null>;
  for (const dim of PULSE_DIMENSIONS) {
    const sum = bucket.sums[dim];
    out[dim] = bucket.n > 0 && sum != null ? round1(sum / bucket.n) : null;
  }
  return out;
}

/**
 * Masque tout groupe n < k.
 * S’il ne reste qu’une équipe masquée alors que le global et les autres
 * équipes sont publiés, on masque aussi la plus petite équipe restante
 * (attaque par différence).
 */
export function applyKAndSubtraction(buckets: PulseBucket[], k = PULSE_K): PulseBucketOut[] {
  const suppressed = new Set(buckets.filter((b) => b.n < k).map((b) => b.key));
  const visible = () => buckets.filter((b) => !suppressed.has(b.key) && b.n >= k);
  const hidden = () => buckets.filter((b) => suppressed.has(b.key));

  while (hidden().length === 1 && visible().length >= 1) {
    const smallest = [...visible()].sort((a, b) => a.n - b.n || a.key.localeCompare(b.key))[0];
    if (!smallest) break;
    suppressed.add(smallest.key);
  }

  return buckets.map((bucket) => {
    if (suppressed.has(bucket.key) || bucket.n < k) {
      return { key: bucket.key, label: bucket.label, n: bucket.n, suppressed: true as const };
    }
    return {
      key: bucket.key,
      label: bucket.label,
      n: bucket.n,
      suppressed: false as const,
      means: meansFromBucket(bucket),
    };
  });
}

export function suppressIfBelowK(n: number, value: number | null, k = PULSE_K): { suppressed: true } | { suppressed: false; value: number } {
  if (n < k || value == null || !Number.isFinite(value)) return { suppressed: true };
  return { suppressed: false, value: round1(value) };
}
