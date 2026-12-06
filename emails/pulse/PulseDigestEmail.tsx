import { Button, Text } from "@react-email/components";
import { PulseLayout } from "./PulseLayout";

export function PulseDigestEmail({
  title,
  weekLabel,
  mood,
  caption,
  sentence,
  participation,
  dimensions,
  watch,
  href,
  insufficient,
}: {
  title: string;
  weekLabel?: string;
  mood?: string;
  caption?: string;
  sentence?: string;
  participation?: string;
  dimensions?: Array<{ label: string; value: string; trend: string }>;
  watch?: string;
  href: string;
  insufficient?: boolean;
}) {
  return (
    <PulseLayout preheader={insufficient ? "Pas assez de réponses pour un résultat anonyme." : title}>
      {insufficient ? (
        <Text>Pas assez de réponses la semaine dernière pour un résultat anonyme.</Text>
      ) : (
        <>
          {weekLabel ? (
            <Text style={{ margin: "0 0 8px", fontSize: 12, color: "#5B6380" }}>Semaine du {weekLabel}</Text>
          ) : null}
          <Text style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>
            Température globale {mood}/5 · {caption}
          </Text>
          {sentence ? <Text style={{ margin: "0 0 12px" }}>{sentence}</Text> : null}
          {participation ? <Text style={{ margin: "0 0 16px" }}>Participation {participation}</Text> : null}
          {dimensions?.length ? (
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ marginBottom: 16 }}>
              <tbody>
                {dimensions.map((row) => (
                  <tr key={row.label}>
                    <td style={{ padding: "6px 0", borderBottom: "1px solid #EEE", fontSize: 14 }}>{row.label}</td>
                    <td style={{ padding: "6px 0", borderBottom: "1px solid #EEE", fontSize: 14, fontWeight: 800 }} align="right">
                      {row.value} · {row.trend}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {watch ? (
            <Text style={{ margin: "0 0 16px" }}>
              <strong>À surveiller.</strong> {watch}
            </Text>
          ) : null}
          <Button href={href} style={{ backgroundColor: "#6E5BFF", color: "#fff", borderRadius: 999, padding: "12px 20px", fontWeight: 800, textDecoration: "none" }}>
            Voir le détail dans votre espace →
          </Button>
          <Text style={{ margin: "20px 0 0", fontSize: 12, color: "#5B6380" }}>
            Ces résultats sont des moyennes anonymes, calculées uniquement sur des groupes d’au moins 5 réponses. Aucune réponse individuelle n’est accessible.
          </Text>
        </>
      )}
    </PulseLayout>
  );
}
