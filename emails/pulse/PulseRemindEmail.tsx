import { Button, Text } from "@react-email/components";
import { PulseCheckinBlock, type PulseMailFace, type PulseMailScale } from "./PulseCheckinBlock";
import { PulseLayout } from "./PulseLayout";

export function PulseRemindEmail({
  firstName,
  faces,
  scales,
  formAction,
  spaceHref,
  unsubscribeHref,
}: {
  firstName: string;
  faces: PulseMailFace[];
  scales: PulseMailScale[];
  formAction: string;
  spaceHref: string;
  unsubscribeHref: string;
}) {
  return (
    <PulseLayout preheader="Ton check-in Pulse t’attend. 30 secondes, anonyme.">
      <Text style={{ margin: "0 0 12px" }}>
        Bonjour {firstName}, dans l’ensemble, comment s’est passée ta semaine ?
      </Text>
      <PulseCheckinBlock faces={faces} scales={scales} formAction={formAction} />
      <Text style={{ margin: "20px 0 12px", fontSize: 13, color: "#5B6380" }}>
        Tu peux aussi finir dans ton espace, si tu préfères.
      </Text>
      <Button href={spaceHref} style={{ backgroundColor: "#6E5BFF", color: "#fff", borderRadius: 999, padding: "12px 20px", fontWeight: 800, textDecoration: "none" }}>
        Ouvrir Pulse dans mon espace →
      </Button>
      <Text style={{ margin: "20px 0 0", fontSize: 12 }}>
        <a href={unsubscribeHref} style={{ color: "#5B6380" }}>
          Ne plus recevoir ce rappel
        </a>
      </Text>
    </PulseLayout>
  );
}
