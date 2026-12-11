import { describe, expect, it } from "vitest";
import {
  clientSuiviKind,
  clientSuiviStepFromDossierStatus,
} from "@/lib/entreprise/client-formation-suivi";

describe("suivi formations entreprise", () => {
  it("mappe le statut dossier vers la pipeline client", () => {
    expect(clientSuiviStepFromDossierStatus("qualification")).toBe("demande");
    expect(clientSuiviStepFromDossierStatus("devis")).toBe("devis");
    expect(clientSuiviStepFromDossierStatus("convention")).toBe("convention");
    expect(clientSuiviStepFromDossierStatus("session")).toBe("convention");
    expect(clientSuiviStepFromDossierStatus("cloture")).toBe("realisee");
  });

  it("distingue catalogue et créer et demander", () => {
    expect(clientSuiviKind({ source: "dashboard_request" }).kind).toBe("catalogue");
    expect(clientSuiviKind({ source: "surmesure_request" }).kindLabel).toBe("Créer et demander");
  });
});
