import { ImageResponse } from "next/og";

export const alt = "Dashboard RH Byound — illustration, données de test";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#070C1C",
          color: "white",
          padding: 56,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 480, justifyContent: "center" }}>
          <div style={{ fontSize: 18, letterSpacing: 4, color: "rgba(255,255,255,0.45)" }}>LA PLATEFORME BYOUND</div>
          <div style={{ marginTop: 24, fontSize: 48, fontWeight: 700, lineHeight: 1.05 }}>
            Une plateforme. Un espace par rôle.
          </div>
          <div style={{ marginTop: 16, fontSize: 22, color: "rgba(201,194,255,0.95)" }}>Les mêmes données.</div>
        </div>
        <div
          style={{
            marginLeft: 40,
            flex: 1,
            borderRadius: 28,
            background: "linear-gradient(165deg,#2A1F78 0%,#0B1024 100%)",
            padding: 28,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18 }}>
            <span>Dashboard RH</span>
            <span style={{ color: "#C9C2FF" }}>Espace · RH</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 16, color: "rgba(255,255,255,0.5)" }}>Exemple · données de test</span>
            <span style={{ fontSize: 32, fontWeight: 700, marginTop: 8 }}>Camille Martin</span>
            <span style={{ marginTop: 8, fontSize: 20, color: "rgba(255,255,255,0.7)" }}>12 collaborateurs · 4 parcours</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
