import { describe, expect, it } from "vitest";
import { hashProgramStructure, programChangedSinceSend } from "@/lib/training-courses/program-hash";
import { qualiopiCriteria } from "@/lib/training-courses/qualiopi-completeness";
import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import {
  isIncomingCourseRequest,
  primaryActionForCourse,
  resolvePipelineStep,
  statusChip,
} from "@/lib/training-courses/proposal-pipeline";
import { sectionColor } from "@/lib/training-courses/section-colors";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

const course = (overrides: Partial<SurMesureCourse> = {}): SurMesureCourse => ({
  id: "c1",
  title: "Diagnostics",
  short_description: "Desc",
  long_description: null,
  duration: "5 jours",
  level: "Intermédiaire",
  domain: "Immo",
  prerequisites: null,
  specific_needs: null,
  objectives: ["A"],
  audience: ["B"],
  skills: [],
  formats: [],
  intra_price: 5000,
  inter_price: null,
  program_structure: [],
  updated_at: null,
  created_at: null,
  ...overrides,
});

describe("hashProgramStructure", () => {
  it("change si un titre de chapitre change", () => {
    const a = [{ id: "s", title: "S", chapters: [{ id: "c", title: "C", subchapters: [] }] }];
    const b = [{ id: "s", title: "S", chapters: [{ id: "c", title: "Autre", subchapters: [] }] }];
    expect(hashProgramStructure(a)).not.toBe(hashProgramStructure(b));
    expect(programChangedSinceSend(b, hashProgramStructure(a))).toBe(true);
    expect(programChangedSinceSend(a, hashProgramStructure(a))).toBe(false);
  });
});

describe("qualiopiCriteria", () => {
  it("compte 7 critères sans inventer de données", () => {
    const list = qualiopiCriteria(course(), []);
    expect(list).toHaveLength(7);
    expect(list.filter((c) => c.done).map((c) => c.id)).toEqual(["objectives", "audience"]);
  });
});

function quote(overrides: Partial<QuoteToInvoice> = {}): QuoteToInvoice {
  return {
    dossierId: "d1",
    orgId: "org",
    trainingCourseId: "c1",
    courseTitle: "Diagnostics",
    quoteNumber: null,
    devisSentAt: null,
    conventionSentAt: null,
    contactEmail: null,
    contactName: null,
    amountHtCents: 0,
    amountTvaCents: 0,
    amountTtcCents: 0,
    billedHtCents: 0,
    invoiceId: null,
    invoiceNumber: null,
    hasDevis: false,
    canIssue: false,
    blockedReason: null,
    ...overrides,
  };
}

describe("pipeline", () => {
  it("reste à Acceptée tant qu’il n’y a pas de devis lié", () => {
    expect(resolvePipelineStep(course({ proposal_status: "accepted" }), [])).toBe("accepted");
    expect(statusChip(course({ proposal_status: "accepted" }), "Printngo").tone).toBe("green");
  });

  it("n’hérite pas des devis ou factures d’une autre formation du compte", () => {
    const other = quote({
      dossierId: "d-old",
      trainingCourseId: null,
      courseTitle: "Autre",
      quoteNumber: "D-001",
      devisSentAt: "2026-01-01",
      conventionSentAt: "2026-01-02",
      amountHtCents: 12000_00,
      amountTtcCents: 12000_00,
      billedHtCents: 12000_00,
      invoiceId: "inv-1",
      invoiceNumber: "F-001",
      hasDevis: true,
    });
    expect(resolvePipelineStep(course({ proposal_status: "draft" }), [other])).toBe("draft");
    expect(
      resolvePipelineStep(course({ proposal_status: "draft" }), [
        { ...other, trainingCourseId: "other-course" },
      ]),
    ).toBe("draft");
    expect(
      resolvePipelineStep(course({ proposal_status: "accepted" }), [other], "incoming"),
    ).toBe("draft");
  });

  it("demande entrante : Demande → Devis → Convention, sans proposition Super", () => {
    const draft = course({
      proposal_status: "draft",
      long_description: "Demande entreprise : pyramide des âges",
    });
    expect(isIncomingCourseRequest({ longDescription: draft.long_description })).toBe(true);
    expect(resolvePipelineStep(draft, [], "incoming")).toBe("draft");
    expect(primaryActionForCourse(draft, "draft", "incoming", []).label).toBe("Faire le devis");

    const withDevis = [quote({ hasDevis: true, devisSentAt: "2026-12-11" })];
    expect(resolvePipelineStep(draft, withDevis, "incoming")).toBe("quote");
    expect(primaryActionForCourse(draft, "quote", "incoming", withDevis).label).toBe(
      "Faire la convention",
    );

    const withConv = [quote({ hasDevis: true, devisSentAt: "2026-12-11", conventionSentAt: "2026-12-12" })];
    expect(resolvePipelineStep(draft, withConv, "incoming")).toBe("convention");
  });
});

describe("sectionColor", () => {
  it("cycle violet / bleu / teal", () => {
    expect(sectionColor(0)).toBe("#8B7BFF");
    expect(sectionColor(1)).toBe("#5EA2FF");
    expect(sectionColor(2)).toBe("#3FD0B8");
  });
});
