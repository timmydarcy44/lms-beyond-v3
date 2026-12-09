import { describe, expect, it } from "vitest";
import { buildPublicPageCompletion } from "./public-page-completion";

describe("public page completion", () => {
  it("reste incomplète sans accroche ni vérification", () => {
    const result = buildPublicPageCompletion({
      expertId: "11111111-1111-4111-8111-111111111111",
      firstName: "Timmy",
      lastName: "Darcy",
      headline: "Formateur",
      tagline: "",
      bio: "Bio",
      photoUrl: "https://cdn.example/p.jpg",
      specialties: ["IA"],
      formats: ["Visio"],
      regions: ["France entière"],
    });
    expect(result.status).toBe("incomplete");
    expect(result.missing.some((item) => item.id === "accroche")).toBe(true);
  });
});
