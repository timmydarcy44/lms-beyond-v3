import { jsPDF } from "jspdf";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { splitPrerequisites } from "@/lib/training-courses/surmesure-ui";
import { buildSessionPlan } from "@/lib/training-courses/surmesure-planning";
import { formatProposalDate } from "@/lib/training-courses/surmesure-proposals";

export function buildSurMesureProposalPdf(opts: {
  course: SurMesureCourse;
  organizationName: string;
}): Buffer {
  const { course, organizationName } = opts;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const margin = 16;
  const pageW = 210;
  const maxW = pageW - margin * 2;
  let y = 18;

  const ensure = (need: number) => {
    if (y + need > 278) {
      doc.addPage();
      y = 18;
    }
  };

  const heading = (text: string) => {
    ensure(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(40, 32, 90);
    doc.text(text, margin, y);
    y += 7;
  };

  const para = (text: string | null | undefined) => {
    const value = String(text ?? "").trim();
    if (!value) return;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 35);
    const chunks = doc.splitTextToSize(value, maxW) as string[];
    for (const chunk of chunks) {
      ensure(6);
      doc.text(chunk, margin, y);
      y += 5;
    }
    y += 2;
  };

  const bullets = (items: string[]) => {
    const clean = items.map((s) => s.trim()).filter(Boolean);
    if (!clean.length) {
      para("—");
      return;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 35);
    for (const item of clean) {
      const chunks = doc.splitTextToSize(`•  ${item}`, maxW) as string[];
      for (const chunk of chunks) {
        ensure(6);
        doc.text(chunk, margin, y);
        y += 5;
      }
    }
    y += 2;
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(90, 80, 140);
  doc.text("BYOUND — PROPOSITION DE FORMATION SUR-MESURE", margin, y);
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(17, 17, 24);
  const titleChunks = doc.splitTextToSize(course.title || "Formation sur-mesure", maxW) as string[];
  for (const chunk of titleChunks) {
    ensure(8);
    doc.text(chunk, margin, y);
    y += 8;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(70, 70, 80);
  para(`Organisation : ${organizationName}`);
  para(
    [
      course.duration,
      course.level,
      course.domain,
      course.formats?.filter(Boolean).join(" · ") || null,
    ]
      .filter(Boolean)
      .join(" · "),
  );
  para(`Proposée le ${formatProposalDate(course.proposed_at ?? null)}`);

  if (course.short_description) {
    heading("Présentation");
    para(course.short_description);
  }
  if (course.long_description) {
    heading("Description");
    para(course.long_description);
  }

  heading("Objectifs pédagogiques");
  bullets(course.objectives ?? []);

  heading("Public");
  bullets(course.audience ?? []);

  heading("Prérequis");
  bullets(splitPrerequisites(course.prerequisites).filter(Boolean));

  heading("Compétences visées");
  bullets(course.skills ?? []);

  if (course.specific_needs?.trim()) {
    heading("Besoins spécifiques");
    para(course.specific_needs);
  }

  const structure = course.program_structure ?? [];
  if (structure.length) {
    heading("Planning pédagogique");
    const plan = buildSessionPlan(structure, course.duration);
    for (const slot of plan) {
      ensure(10);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(40, 32, 90);
      doc.text(slot.label, margin, y);
      y += 5;
      if (!slot.sections.length) {
        para("Aucune section assignée");
      } else {
        bullets(slot.sections.map((section) => section.title));
      }
    }

    heading("Programme détaillé");
    structure.forEach((section, sIdx) => {
      ensure(8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(17, 17, 24);
      doc.text(`${sIdx + 1}. ${section.title}`, margin, y);
      y += 5;
      if (section.description) para(section.description);
      section.chapters.forEach((chapter, cIdx) => {
        para(`${sIdx + 1}.${cIdx + 1} ${chapter.title}`);
        const subs = chapter.subchapters.map((sub) => sub.title).filter(Boolean);
        if (subs.length) bullets(subs);
      });
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 150);
    doc.text("Document généré par Byound — proposition de formation sur-mesure", pageW / 2, 287, {
      align: "center",
    });
    doc.text(`${i} / ${pageCount}`, pageW - margin, 287, { align: "right" });
  }

  return Buffer.from(doc.output("arraybuffer"));
}

export function proposalPdfFilename(course: SurMesureCourse): string {
  const slug =
    course.slug?.replace(/^sm-/, "") ||
    course.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) ||
    "formation";
  return `proposition-formation-${slug}.pdf`;
}
