export function objectiveProgress(start: number | null, current: number | null, target: number | null) {
  if (current == null || target == null) return null;
  const from = start ?? 0;
  const span = target - from;
  if (span === 0) return current >= target ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((current - from) / span) * 100)));
}

export function formationProgress(done: number | null, total: number | null) {
  if (done == null || total == null || total <= 0) return null;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

export function sanitizeInterviewTextForAi(text: string) {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/g, "[tel]")
    .replace(/(?:salari[ée]|collaborateur(?:rice)?|manager|responsable)\s*:\s*.+$/gim, (line) => {
      const prefix = line.split(":")[0];
      if (/salari/i.test(prefix)) return `${prefix}: le salarié`;
      if (/manager|responsable/i.test(prefix)) return `${prefix}: le manager`;
      return line;
    })
    .slice(0, 20_000);
}
