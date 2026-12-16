import { z } from "zod";

export const DEMO_COMPANY_SIZES = ["1-10", "11-49", "50-249", "250+"] as const;
export type DemoCompanySize = (typeof DEMO_COMPANY_SIZES)[number];

export const DEMO_INTERESTS = [
  "former-equipes",
  "suivre-competences",
  "recruter-alternant",
  "creer-formations",
] as const;
export type DemoInterest = (typeof DEMO_INTERESTS)[number];

export const DEMO_COMPANY_SIZE_OPTIONS: Array<{ value: DemoCompanySize; label: string }> = [
  { value: "1-10", label: "1 – 10" },
  { value: "11-49", label: "11 – 49" },
  { value: "50-249", label: "50 – 249" },
  { value: "250+", label: "250 et +" },
];

export const DEMO_INTEREST_OPTIONS: Array<{ value: DemoInterest; label: string }> = [
  { value: "former-equipes", label: "Former mes équipes" },
  { value: "suivre-competences", label: "Suivre les compétences" },
  { value: "recruter-alternant", label: "Recruter un alternant" },
  { value: "creer-formations", label: "Créer mes formations" },
];

export function demoCompanySizeLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return DEMO_COMPANY_SIZE_OPTIONS.find((item) => item.value === value)?.label ?? null;
}

export function demoInterestLabels(values: string[] | null | undefined): string[] {
  if (!values?.length) return [];
  return values
    .map((value) => DEMO_INTEREST_OPTIONS.find((item) => item.value === value)?.label ?? null)
    .filter((label): label is string => Boolean(label));
}

export const demoCallbackSchema = z.object({
  companyName: z.string().trim().min(1, "Indiquez le nom de l’entreprise."),
  contactName: z.string().trim().min(1, "Indiquez un contact."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Indiquez un e-mail professionnel valide."),
  phone: z
    .string()
    .trim()
    .refine((value) => value.replace(/\D/g, "").length >= 8, "Indiquez un numéro de téléphone pour le rappel."),
  role: z.string().trim().optional().default(""),
  message: z.string().trim().optional().default(""),
  website: z.string().optional().default(""),
  companySize: z.union([z.enum(DEMO_COMPANY_SIZES), z.literal(""), z.null()]).optional(),
  interests: z.array(z.enum(DEMO_INTERESTS)).optional().default([]),
  quote: z.unknown().optional(),
});

export type DemoCallbackInput = z.infer<typeof demoCallbackSchema>;

export function parseDemoCallbackBody(raw: unknown) {
  const parsed = demoCallbackSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"contactName" | "companyName" | "email" | "phone", string>> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key === "contactName" || key === "companyName" || key === "email" || key === "phone") {
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
    }
    const first = parsed.error.issues[0]?.message || "Requête invalide.";
    return { ok: false as const, error: first, fieldErrors };
  }
  const companySize = parsed.data.companySize || null;
  return {
    ok: true as const,
    data: {
      ...parsed.data,
      companySize: companySize && DEMO_COMPANY_SIZES.includes(companySize) ? companySize : null,
      interests: parsed.data.interests ?? [],
    },
  };
}
