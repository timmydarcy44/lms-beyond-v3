import { Body, Head, Html, Preview } from "@react-email/components";
import type { ReactNode } from "react";

export function PulseLayout({ preheader, children }: { preheader: string; children: ReactNode }) {
  return (
    <Html lang="fr">
      <Head>
        <meta name="color-scheme" content="light only" />
      </Head>
      <Preview>{preheader}</Preview>
      <Body style={{ margin: 0, padding: 0, backgroundColor: "#F4F4F1" }}>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: "#F4F4F1", padding: "28px 16px" }}>
          <tbody>
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ maxWidth: 560, backgroundColor: "#ffffff", borderRadius: 24, padding: "28px 28px 32px" }}>
                  <tbody>
                    <tr>
                      <td style={{ fontFamily: "Manrope, Helvetica, Arial, sans-serif", fontSize: 18, fontWeight: 800, color: "#0E1230", paddingBottom: 16 }}>
                        Byound
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontFamily: "Manrope, Helvetica, Arial, sans-serif", color: "#0E1230", fontSize: 15, lineHeight: "22px" }}>
                        {children}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ paddingTop: 28, fontFamily: "Manrope, Helvetica, Arial, sans-serif", fontSize: 13, color: "#5B6380" }}>
                        L’équipe Byound
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </Body>
    </Html>
  );
}
