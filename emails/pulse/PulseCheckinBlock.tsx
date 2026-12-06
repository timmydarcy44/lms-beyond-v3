import type { CSSProperties } from "react";
import { Text } from "@react-email/components";

export type PulseMailFace = { label: string; href: string; emoji: string };
export type PulseMailScale = {
  prompt: string;
  low: string;
  high: string;
  optional?: boolean;
  links: Array<{ value: number; href: string }>;
};

const btn: CSSProperties = {
  display: "inline-block",
  width: 32,
  height: 32,
  lineHeight: "32px",
  textAlign: "center",
  borderRadius: 16,
  backgroundColor: "#F0EEFF",
  color: "#0E1230",
  textDecoration: "none",
  fontWeight: 800,
  fontSize: 13,
};

export function PulseCheckinBlock({
  faces,
  scales,
  formAction,
}: {
  faces: PulseMailFace[];
  scales: PulseMailScale[];
  formAction: string;
}) {
  return (
    <>
      <Text style={{ margin: "16px 0 8px", fontWeight: 800 }}>Tu peux répondre ici, dans ce mail.</Text>
      <Text style={{ margin: "0 0 12px", fontSize: 13, color: "#5B6380" }}>
        Un clic par question. 🔒 Anonyme : ton entreprise ne voit qu’une moyenne d’équipe (5 personnes minimum).
      </Text>
      <table role="presentation" cellPadding={0} cellSpacing={8}>
        <tbody>
          <tr>
            {faces.map((face) => (
              <td key={face.label} align="center">
                <a href={face.href} style={{ textDecoration: "none", fontSize: 28 }}>
                  {face.emoji}
                </a>
                <div style={{ fontSize: 11, color: "#5B6380" }}>{face.label}</div>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      {scales.map((scale) => (
        <div key={scale.prompt} style={{ marginTop: 16 }}>
          <Text style={{ margin: "0 0 4px", fontWeight: 700 }}>
            {scale.prompt}
            {scale.optional ? " (facultatif)" : ""}
          </Text>
          <table role="presentation" cellPadding={0} cellSpacing={6} width="100%">
            <tbody>
              <tr>
                {scale.links.map((link) => (
                  <td key={link.value} align="center">
                    <a href={link.href} style={btn}>
                      {link.value}
                    </a>
                  </td>
                ))}
              </tr>
              <tr>
                <td colSpan={2} style={{ fontSize: 11, color: "#5B6380" }}>
                  {scale.low}
                </td>
                <td colSpan={3} align="right" style={{ fontSize: 11, color: "#5B6380" }}>
                  {scale.high}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ))}
      <Text style={{ margin: "18px 0 8px", fontSize: 13, color: "#5B6380" }}>
        Ou envoie les 5 notes d’un coup (certains webmails masquent ce formulaire) :
      </Text>
      <form action={formAction} method="GET">
        {(["mood", "energy", "workload", "support", "recognition"] as const).map((key) => (
          <div key={key} style={{ marginBottom: 8, fontSize: 13 }}>
            <span style={{ display: "inline-block", width: 120, fontWeight: 700 }}>{label(key)}</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} style={{ marginRight: 8 }}>
                <input type="radio" name={key} value={String(n)} /> {n}
              </label>
            ))}
          </div>
        ))}
        <button
          type="submit"
          style={{
            backgroundColor: "#6E5BFF",
            color: "#fff",
            border: 0,
            borderRadius: 999,
            padding: "10px 16px",
            fontWeight: 800,
          }}
        >
          Enregistrer mes réponses
        </button>
      </form>
    </>
  );
}

function label(key: string) {
  if (key === "mood") return "Semaine";
  if (key === "energy") return "Énergie";
  if (key === "workload") return "Charge";
  if (key === "support") return "Équipe";
  return "Reconnu";
}
