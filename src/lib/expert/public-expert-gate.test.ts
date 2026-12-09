import { describe, expect, it } from "vitest";
import {
  isPublicExpertPublishable,
  looksLikeEmail,
  missingPublicExpertFields,
} from "./public-expert-gate";

const complete = {
  firstName: "Timmy",
  lastName: "Darcy",
  headline: "Formateur en IA",
  tagline: "J’aide les équipes à intégrer l’IA.",
  bio: "Approche concrète, cas réels.",
  photoUrl: "https://cdn.example/photo.jpg",
  specialties: ["Intelligence artificielle › Prompt engineering"],
  formats: ["Distanciel"],
  regions: ["France entière"],
  verifiedAt: "2026-12-08T10:00:00.000Z",
};

describe("public expert gate", () => {
  it("refuse un identifiant e-mail", () => {
    expect(looksLikeEmail("timmy@byound.fr")).toBe(true);
    expect(looksLikeEmail("timmy-darcy")).toBe(false);
  });

  it("n’exige pas l’accroche tant que la colonne n’est pas activée", () => {
    expect(missingPublicExpertFields({ ...complete, tagline: "", requireTagline: false })).toEqual([]);
  });

  it("est publiable dès que le compte est validé, même si la fiche est encore incomplète", () => {
    expect(isPublicExpertPublishable(complete)).toBe(true);
    expect(isPublicExpertPublishable({ ...complete, verifiedAt: null, reviewStatus: "approved" })).toBe(true);
    expect(isPublicExpertPublishable({ ...complete, verifiedAt: null, photoUrl: "" })).toBe(false);
    expect(isPublicExpertPublishable({ firstName: "", lastName: "", reviewStatus: "approved" })).toBe(true);
    expect(isPublicExpertPublishable({ ...complete, verifiedAt: null, reviewStatus: "pending_review" })).toBe(false);
  });

  it("n’empêche pas la publication si l’accroche manque encore", () => {
    expect(isPublicExpertPublishable({ ...complete, tagline: "" })).toBe(true);
    expect(missingPublicExpertFields({ ...complete, tagline: "" }).includes("accroche")).toBe(true);
  });
});
