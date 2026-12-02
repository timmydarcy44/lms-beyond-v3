export function encodeAgendaNextStep(title: string, date = "", time = "") {
  const action = title.trim();
  if (!action) return "";
  if (!date) return action;
  return time ? `${action} | ${date} | ${time}` : `${action} | ${date}`;
}

export function decodeAgendaNextStep(raw: string) {
  const parts = raw.split(" | ").map((part) => part.trim());
  if (parts.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(parts[1] ?? "")) {
    return { title: parts[0] ?? "", date: parts[1] ?? "", time: /^\d{2}:\d{2}$/.test(parts[2] ?? "") ? parts[2] ?? "" : "" };
  }
  return { title: raw.trim(), date: "", time: "" };
}

export function formatAgendaNextStepLabel(title: string, date = "", time = "") {
  const action = title.trim();
  if (!action && !date) return "";
  const when = [date, time].filter(Boolean).join(" à ");
  return [action, when].filter(Boolean).join(" · ");
}
