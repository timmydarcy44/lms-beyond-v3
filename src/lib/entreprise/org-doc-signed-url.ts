import { createHmac, timingSafeEqual } from "crypto";

export type OrgDocResourceKind = "devis" | "convention" | "invoice" | "zip" | "csv";

type Payload = {
  org: string;
  kind: OrgDocResourceKind;
  id: string;
  exp: number;
};

const TTL_SEC = 15 * 60;

function secret() {
  return (
    process.env.DOCUMENT_URL_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "byound-org-docs-dev"
  );
}

function sign(body: string) {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

export function signOrgDocQuery(params: {
  orgId: string;
  kind: OrgDocResourceKind;
  id: string;
  nowMs?: number;
}): string {
  const payload: Payload = {
    org: params.orgId,
    kind: params.kind,
    id: params.id,
    exp: Math.floor((params.nowMs ?? Date.now()) / 1000) + TTL_SEC,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return new URLSearchParams({ t: body, s: sign(body) }).toString();
}

export function verifyOrgDocQuery(
  search: URLSearchParams,
  expected: { orgId: string; kind: OrgDocResourceKind; id: string },
): { ok: true } | { ok: false; error: string } {
  const body = search.get("t") ?? "";
  const sig = search.get("s") ?? "";
  if (!body || !sig) return { ok: false, error: "missing" };
  const expectedSig = sign(body);
  try {
    const a = Buffer.from(expectedSig);
    const b = Buffer.from(sig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, error: "bad_sig" };
  } catch {
    return { ok: false, error: "bad_sig" };
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Payload;
    if (payload.exp * 1000 < Date.now()) return { ok: false, error: "expired" };
    if (payload.org !== expected.orgId || payload.kind !== expected.kind || payload.id !== expected.id) {
      return { ok: false, error: "mismatch" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "bad_payload" };
  }
}

export function withSignedQuery(path: string, query: string) {
  return path.includes("?") ? `${path}&${query}` : `${path}?${query}`;
}
