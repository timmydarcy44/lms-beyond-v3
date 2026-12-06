import { Button, Text } from "@react-email/components";
import { PulseCheckinBlock, type PulseMailFace, type PulseMailScale } from "./PulseCheckinBlock";
import { PulseLayout } from "./PulseLayout";

export function PulseLaunchEmail({
  firstName,
  href,
  faces,
  scales,
  formAction,
}: {
  firstName: string;
  href: string;
  faces?: PulseMailFace[];
  scales?: PulseMailScale[];
  formAction?: string;
}) {
  return (
    <PulseLayout preheader="5 questions, une fois par semaine. Tes réponses restent anonymes.">
      <Text style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 800 }}>Bonjour {firstName},</Text>
      <Text style={{ margin: "0 0 12px" }}>
        À partir de lundi, Byound lance Pulse dans ton espace : chaque semaine, 5 questions rapides pour savoir comment tu vas au travail. Ton énergie, ta charge de travail, le soutien de ton équipe, la reconnaissance.
      </Text>
      <Text style={{ margin: "0 0 12px" }}>
        Ça prend 30 secondes. Et ça sert à quelque chose : tu suis ta propre évolution, et ton entreprise voit le climat général de l’équipe pour agir quand quelque chose coince.
      </Text>
      <Text style={{ margin: "0 0 8px", fontWeight: 800 }}>Tes réponses sont anonymes. Pour de vrai.</Text>
      <Text style={{ margin: "0 0 4px" }}>– Ton entreprise ne voit jamais tes réponses, ni ton nom, ni tes notes.</Text>
      <Text style={{ margin: "0 0 4px" }}>– Elle voit seulement une moyenne d’équipe, calculée sur au moins 5 personnes.</Text>
      <Text style={{ margin: "0 0 16px" }}>– Ton historique personnel n’est visible que par toi, dans ton espace Byound.</Text>
      <Text style={{ margin: "0 0 16px" }}>
        Si un jour ça ne va pas, Pulse te propose aussi de l’aide : parler à un professionnel extérieur à l’entreprise, ou demander un échange à ton manager, si tu le souhaites.
      </Text>
      {faces && scales && formAction ? (
        <PulseCheckinBlock faces={faces} scales={scales} formAction={formAction} />
      ) : null}
      <Button href={href} style={{ backgroundColor: "#6E5BFF", color: "#fff", borderRadius: 999, padding: "12px 20px", fontWeight: 800, textDecoration: "none", marginTop: 16 }}>
        Découvrir Pulse →
      </Button>
      <Text style={{ margin: "20px 0 0", fontSize: 13, color: "#5B6380" }}>
        Répondre est facultatif. Tu peux désactiver les rappels à tout moment depuis ton espace.
      </Text>
    </PulseLayout>
  );
}
