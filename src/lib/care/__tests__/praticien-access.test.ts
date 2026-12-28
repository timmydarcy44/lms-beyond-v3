import { describe, expect, it } from "vitest";
import { canOpenPraticienDashboard, PRATICIEN_DASHBOARD_PATH } from "@/lib/care/grant-praticien-access";

describe("canOpenPraticienDashboard", () => {
  it("ouvre le dashboard si is_care_expert", () => {
    expect(canOpenPraticienDashboard({ email: "marie@cabinet.fr", isCareExpert: true })).toBe(true);
  });

  it("refuse un expert formation sans Care", () => {
    expect(canOpenPraticienDashboard({ email: "formateur@byound.fr", isCareExpert: false })).toBe(false);
  });

  it("garde l’accès Jessica et Jade", () => {
    expect(canOpenPraticienDashboard({ email: "contentin.cabinet@gmail.com", isCareExpert: false })).toBe(true);
  });

  it("pointe l’invitation vers /dashboard/praticien", () => {
    expect(PRATICIEN_DASHBOARD_PATH).toBe("/dashboard/praticien");
  });
});
