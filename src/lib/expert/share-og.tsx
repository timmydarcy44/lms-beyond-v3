import { ImageResponse } from "next/og";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";

export const SHARE_OG_SIZE = { width: 1200, height: 630 };
export const SHARE_OG_ALT = "Byound";

async function asDataUrl(url: string | null | undefined, fallbackType = "image/png") {
  const src = String(url ?? "").trim();
  if (!src) return null;
  try {
    const absolute = /^https?:\/\//i.test(src) ? src : `${BYOUND_PUBLIC_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`;
    const res = await fetch(absolute, { cache: "force-cache" });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const type = res.headers.get("content-type") || fallbackType;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function expertShareImage(input: {
  title: string;
  kicker: string;
  photoUrl?: string | null;
}) {
  const logo = await asDataUrl(`${BYOUND_PUBLIC_ORIGIN}/brand/logo-byound-blanc.png`);
  const photo = await asDataUrl(input.photoUrl);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#050505",
          color: "#F4F5F7",
          padding: "64px 72px",
        }}
      >
        {logo ? (
          <img src={logo} alt="Byound" width={280} height={72} style={{ objectFit: "contain", objectPosition: "left" }} />
        ) : (
          <div style={{ display: "flex", fontSize: 42, fontWeight: 800, letterSpacing: -1 }}>Byound</div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          {photo ? (
            <img
              src={photo}
              alt=""
              width={168}
              height={168}
              style={{ borderRadius: 36, objectFit: "cover", border: "3px solid rgba(255,255,255,0.18)" }}
            />
          ) : (
            <div
              style={{
                width: 168,
                height: 168,
                borderRadius: 36,
                background: "#1A1A1A",
                border: "3px solid rgba(255,255,255,0.12)",
              }}
            />
          )}
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 760 }}>
            <div style={{ fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: "rgba(255,255,255,0.55)", marginBottom: 12 }}>
              {input.kicker}
            </div>
            <div style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5 }}>{input.title}</div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "rgba(255,255,255,0.45)" }}>
          <span>Formateur Byound</span>
          <span>byound.fr</span>
        </div>
      </div>
    ),
    { ...SHARE_OG_SIZE },
  );
}
