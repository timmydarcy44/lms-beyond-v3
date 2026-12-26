export function formatPhoneFr(value: string | null | undefined) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  let national = digits;
  if (digits.startsWith("33") && digits.length >= 11) national = `0${digits.slice(2)}`;
  if (national.length === 10) return national.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  return raw;
}
