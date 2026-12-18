type BuilderSnap = {
  general?: { publisher?: string; content_kind?: string };
  publisher?: string;
} | null | undefined;

export function isByoundPublisher(snap: BuilderSnap) {
  return String(snap?.general?.publisher ?? snap?.publisher ?? "").toLowerCase() === "byound";
}

export function isByoundLmsModule(snap: BuilderSnap) {
  return isByoundPublisher(snap) && String(snap?.general?.content_kind ?? "").toLowerCase() === "module";
}

export function isByoundLmsFormation(snap: BuilderSnap) {
  return isByoundPublisher(snap) && !isByoundLmsModule(snap);
}
