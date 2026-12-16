import { describe, expect, it } from "vitest";
import {
  shouldInjectQualiopiInPremiumShell,
  shouldShowPublicQualiopiSection,
} from "@/lib/edge-site/byound-business-qualiopi";

describe("shouldShowPublicQualiopiSection", () => {
  it("affiche la section sur l’accueil et les pages générales", () => {
    expect(shouldShowPublicQualiopiSection("/")).toBe(true);
    expect(shouldShowPublicQualiopiSection("/edge-lab")).toBe(true);
    expect(shouldShowPublicQualiopiSection("/business")).toBe(true);
    expect(shouldShowPublicQualiopiSection("/ecole")).toBe(true);
    expect(shouldShowPublicQualiopiSection("/formations")).toBe(true);
    expect(shouldShowPublicQualiopiSection("/formations/bts")).toBe(true);
    expect(shouldShowPublicQualiopiSection("/business/gestion-competences")).toBe(true);
  });

  it("ne l’affiche pas sur une fiche formateur publique", () => {
    expect(shouldShowPublicQualiopiSection("/experts/timmy-darcy-10")).toBe(false);
    expect(shouldInjectQualiopiInPremiumShell("/experts/timmy-darcy-10")).toBe(false);
  });

  it("ne l’affiche pas sur une fiche de formation précise", () => {
    expect(shouldShowPublicQualiopiSection("/business/formations/ia-generative-en-equipe")).toBe(false);
    expect(shouldShowPublicQualiopiSection("/formations/ia-generative-en-equipe")).toBe(false);
    expect(shouldShowPublicQualiopiSection("/edge-lab/business/formations/conduire-le-changement")).toBe(false);
    expect(shouldShowPublicQualiopiSection("/ecole/ntc/ai-business")).toBe(false);
    expect(shouldShowPublicQualiopiSection("/former-vos-equipes/module-ia")).toBe(false);
  });

  it("injecte la section d’accueil dans HomePage, pas dans le shell", () => {
    expect(shouldShowPublicQualiopiSection("/")).toBe(true);
    expect(shouldInjectQualiopiInPremiumShell("/")).toBe(false);
    expect(shouldInjectQualiopiInPremiumShell("/business")).toBe(true);
    expect(shouldInjectQualiopiInPremiumShell("/business/formations/ia-generative-equipe")).toBe(false);
    expect(shouldInjectQualiopiInPremiumShell("/business/demo")).toBe(false);
    expect(shouldInjectQualiopiInPremiumShell("/edge-lab/business/demo")).toBe(false);
  });
});
