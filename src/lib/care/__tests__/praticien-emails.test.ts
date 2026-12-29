import { describe, expect, it } from "vitest";
import { isByoundCarePraticienEmail, isJessicaCabinetEmail } from "@/lib/care/praticien-emails";

describe("praticien emails", () => {
  it("recognises Jessica’s cabinet address", () => {
    expect(isByoundCarePraticienEmail("contentin.cabinet@gmail.com")).toBe(true);
    expect(isByoundCarePraticienEmail("Contentin.Cabinet@gmail.com")).toBe(true);
  });

  it("recognises Anaïs’s cabinet address without Jessica’s invoices", () => {
    expect(isByoundCarePraticienEmail("anais.bouquerel@byoundcare.fr")).toBe(true);
    expect(isJessicaCabinetEmail("anais.bouquerel@byoundcare.fr")).toBe(false);
    expect(isJessicaCabinetEmail("contentin.cabinet@gmail.com")).toBe(true);
  });

  it("does not grant access to arbitrary accounts", () => {
    expect(isByoundCarePraticienEmail("timmydarcy44@gmail.com")).toBe(false);
    expect(isByoundCarePraticienEmail(null)).toBe(false);
  });
});
