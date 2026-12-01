import { readFileSync } from "node:fs";
import { join } from "node:path";
import { jsPDF } from "jspdf";
import { BYOUND_COMPANY, companyPostalAddress } from "@/lib/company";
import { QUALIOPI_HANDICAP_REFERENT_SHORT } from "@/lib/qualiopi/public-copy";
import {
  durationDays,
  formatPriceHtPdf,
  formatValidUntil,
  isOpcoFundable,
  proposalReference,
  totalHoursLabel,
} from "@/lib/training-courses/proposal-view";
import { buildSessionPlan, type SessionSlot } from "@/lib/training-courses/surmesure-planning";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { splitPrerequisites } from "@/lib/training-courses/surmesure-ui";

const PAGE = { w: 210, h: 297 };
/** Bleu nuit carte de visite / site (#070C1C) — pas le violet navy. */
const C = {
  cream: [244, 244, 241] as const,
  navy: [7, 12, 28] as const,
  navyMid: [18, 26, 50] as const,
  violet: [110, 91, 255] as const,
  ink: [7, 12, 28] as const,
  muted: [91, 99, 128] as const,
  white: [255, 255, 255] as const,
  tile: [236, 236, 242] as const,
  line: [220, 220, 228] as const,
};
const LOGO_RATIO = 1024 / 341;

function byoundLogoDataUrl(variant: "blanc" | "noir"): string | null {
  const file = `logo-byound-${variant}.png`;
  const roots = [
    join(process.cwd(), "public", "brand"),
    join(process.cwd(), "src", "lib", "brand"),
  ];
  for (const root of roots) {
    try {
      const buf = readFileSync(join(root, file));
      if (buf.length) return `data:image/png;base64,${buf.toString("base64")}`;
    } catch {
      /* essai suivant */
    }
  }
  return null;
}

function drawByoundLogo(
  doc: jsPDF,
  variant: "blanc" | "noir",
  x: number,
  y: number,
  heightMm: number,
): number {
  const widthMm = heightMm * LOGO_RATIO;
  const data = byoundLogoDataUrl(variant);
  if (data) {
    try {
      doc.addImage(data, "PNG", x, y, widthMm, heightMm);
      return widthMm;
    } catch {
      /* repli texte */
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(heightMm * 2.2);
  rgb(doc, variant === "blanc" ? C.white : C.ink);
  doc.text("Byound", x, y + heightMm * 0.78);
  return 22;
}

const MARGIN = 14;
const HEADER_H = 18;
const FOOTER_H = 14;
const CONTENT_W = PAGE.w - MARGIN * 2;
const MATIN_TIMES = ["9h00", "10h30", "11h30"];
const APRES_TIMES = ["13h30", "14h45", "16h00"];

function rgb(doc: jsPDF, color: readonly [number, number, number]) {
  doc.setFillColor(color[0], color[1], color[2]);
  doc.setTextColor(color[0], color[1], color[2]);
  doc.setDrawColor(color[0], color[1], color[2]);
}

function coverDateLabel(iso: string | null | undefined): string {
  const d = iso?.trim() ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toLocaleDateString("fr-FR");
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function durationCoverLabel(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  const days = durationDays(raw);
  const hours = totalHoursLabel(raw)?.replace(" au total", "") ?? null;
  if (days && hours) return `${days} jour${days > 1 ? "s" : ""} · ${hours.replace("heures", "h").replace("heure", "h")}`;
  return raw.trim();
}

function groupByDay(slots: SessionSlot[]): Map<number, SessionSlot[]> {
  const map = new Map<number, SessionSlot[]>();
  for (const slot of slots) {
    const list = map.get(slot.day) ?? [];
    list.push(slot);
    map.set(slot.day, list);
  }
  return map;
}

type Sequence = { time: string; title: string; details: string | null };

function sequencesForSlot(slot: SessionSlot): Sequence[] {
  const times = slot.part === "matin" ? MATIN_TIMES : APRES_TIMES;
  const chapters = slot.sections.flatMap((s) => s.chapters);
  return chapters.map((ch, i) => ({
    time: times[i] ?? times[times.length - 1]!,
    title: ch.title,
    details: ch.subchapters.map((sc) => sc.title).filter(Boolean).join(" · ") || null,
  }));
}

export function buildSurMesureProposalPdf(opts: {
  course: SurMesureCourse;
  organizationName: string;
}): Buffer {
  const { course, organizationName } = opts;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const org = organizationName.trim() || "Votre organisation";
  const proposedAt = course.proposed_at || course.created_at;
  const ref = proposalReference(course.id, proposedAt ? new Date(proposedAt) : new Date());
  const validUntil = formatValidUntil(course.proposal_valid_until);
  const formats = (course.formats ?? []).map((f) => f.trim()).filter(Boolean);
  const durationCover = durationCoverLabel(course.duration);
  const groupLabel =
    course.max_intra_participants != null && Number.isFinite(course.max_intra_participants)
      ? `Jusqu'à ${course.max_intra_participants} pers.`
      : null;
  const badge = course.badge_name?.trim() || null;
  const trainer = course.trainer_name?.trim() || null;
  const objectives = (course.objectives ?? []).map((o) => o.trim()).filter(Boolean);
  const skills = (course.skills ?? []).map((s) => s.trim()).filter(Boolean);
  const audience = (course.audience ?? []).map((a) => a.trim()).filter(Boolean);
  const prereqs = splitPrerequisites(course.prerequisites).map((s) => s.trim()).filter(Boolean);
  const besoin = (course.specific_needs || course.long_description || "").trim();
  const accroche = course.short_description?.trim() || null;
  const evalItems = [
    course.proposal_eval_before?.trim()
      ? { kicker: "Avant", title: "En amont", body: course.proposal_eval_before.trim() }
      : null,
    course.proposal_eval_during?.trim()
      ? { kicker: "Pendant", title: "En formation", body: course.proposal_eval_during.trim() }
      : null,
    course.proposal_eval_after?.trim()
      ? { kicker: "Après", title: "Après la formation", body: course.proposal_eval_after.trim() }
      : null,
  ].filter(Boolean) as Array<{ kicker: string; title: string; body: string }>;
  const ht = course.intra_price;
  const hasPrice = ht != null && Number.isFinite(Number(ht));
  const tva = hasPrice ? Number(ht) * 0.2 : null;
  const ttc = hasPrice ? Number(ht) * 1.2 : null;
  const slots = buildSessionPlan(course.program_structure ?? [], course.duration);
  const days = groupByDay(slots);
  const daysCount = durationDays(course.duration);

  const wrap = (text: string, width: number, size = 10) => {
    doc.setFontSize(size);
    return doc.splitTextToSize(text, width) as string[];
  };

  /* —— Couverture —— */
  rgb(doc, C.navy);
  doc.rect(0, 0, PAGE.w, PAGE.h, "F");

  drawByoundLogo(doc, "blanc", MARGIN, 14, 9);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  rgb(doc, [168, 174, 198]);
  doc.text(`Proposée le ${coverDateLabel(proposedAt)}`, PAGE.w - MARGIN, 20, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  rgb(doc, C.violet);
  doc.text("PROPOSITION DE FORMATION  ·  SUR MESURE", MARGIN, 48);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  rgb(doc, C.white);
  const titleLines = wrap(course.title, CONTENT_W, 26);
  let y = 62;
  for (const line of titleLines.slice(0, 5)) {
    doc.text(line, MARGIN, y);
    y += 11;
  }

  if (accroche) {
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    rgb(doc, [188, 192, 214]);
    for (const line of wrap(accroche, CONTENT_W, 11).slice(0, 4)) {
      doc.text(line, MARGIN, y);
      y += 6;
    }
  }

  y += 10;
  const chip = `PR  Préparée pour ${org}`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const chipW = Math.min(CONTENT_W, doc.getTextWidth(chip) + 14);
  rgb(doc, C.navyMid);
  doc.roundedRect(MARGIN, y - 6, chipW, 10, 5, 5, "F");
  rgb(doc, C.white);
  doc.text(chip, MARGIN + 7, y);

  const facts: Array<{ k: string; v: string }> = [];
  if (durationCover) facts.push({ k: "Durée", v: durationCover });
  if (formats.length) facts.push({ k: "Format", v: formats.join(" · ") });
  if (groupLabel) facts.push({ k: "Groupe", v: groupLabel });
  if (badge) facts.push({ k: "À la clé", v: badge });

  const factY = 232;
  if (facts.length) {
    const gap = 4;
    const fw = (CONTENT_W - gap * (facts.length - 1)) / facts.length;
    facts.forEach((f, i) => {
      const x = MARGIN + i * (fw + gap);
      rgb(doc, C.navyMid);
      doc.roundedRect(x, factY, fw, 28, 3, 3, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      rgb(doc, C.violet);
      doc.text(f.k.toUpperCase(), x + 4, factY + 8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      rgb(doc, C.white);
      const lines = wrap(f.v, fw - 8, 9);
      doc.text(lines[0]!, x + 4, factY + 16);
      if (lines[1]) doc.text(lines[1], x + 4, factY + 22);
    });
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  rgb(doc, [168, 174, 198]);
  doc.text(`Réf. ${ref}`, MARGIN, 276);
  if (validUntil) {
    doc.text(`Valable jusqu'au ${validUntil}`, PAGE.w - MARGIN, 276, { align: "right" });
  }

  /* —— Pages intérieures —— */
  let inner = false;
  const paintInner = () => {
    rgb(doc, C.cream);
    doc.rect(0, 0, PAGE.w, PAGE.h, "F");
    rgb(doc, C.white);
    doc.rect(0, 0, PAGE.w, HEADER_H, "F");
    rgb(doc, C.line);
    doc.setLineWidth(0.2);
    doc.line(0, HEADER_H, PAGE.w, HEADER_H);
    drawByoundLogo(doc, "noir", MARGIN, 5, 7);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    rgb(doc, C.violet);
    doc.text("PROPOSITION DE FORMATION", PAGE.w - MARGIN, 8, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    rgb(doc, C.muted);
    doc.text(`${org}  ·  Réf. ${ref}`, PAGE.w - MARGIN, 13, { align: "right" });
  };

  const startInner = () => {
    doc.addPage();
    paintInner();
    inner = true;
    y = HEADER_H + 10;
  };

  const ensure = (need: number) => {
    if (!inner) startInner();
    if (y + need <= PAGE.h - FOOTER_H - 4) return;
    doc.addPage();
    paintInner();
    y = HEADER_H + 10;
  };

  const kicker = (text: string) => {
    ensure(10);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    rgb(doc, C.violet);
    doc.text(text.toUpperCase(), MARGIN, y);
    y += 6;
  };

  const h1 = (text: string) => {
    ensure(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    rgb(doc, C.ink);
    doc.text(text, MARGIN, y);
    y += 8;
  };

  /* Besoin */
  startInner();
  kicker("VOTRE BESOIN");
  h1("Ce que nous avons compris");
  if (besoin) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    rgb(doc, C.ink);
    const lines = wrap(besoin, CONTENT_W, 10);
    ensure(lines.length * 5 + 4);
    for (const line of lines) {
      ensure(6);
      doc.text(line, MARGIN, y);
      y += 5;
    }
    y += 4;
  }

  const tiles: Array<{ k: string; v: string }> = [];
  if (durationCover) tiles.push({ k: "Durée", v: durationCover });
  if (formats.length) tiles.push({ k: "Format", v: formats.join(" · ") });
  if (groupLabel) tiles.push({ k: "Groupe", v: groupLabel });
  if (trainer) tiles.push({ k: "Animation", v: trainer });
  if (tiles.length) {
    const gap = 3.5;
    const cols = Math.min(4, tiles.length);
    const tw = (CONTENT_W - gap * (cols - 1)) / cols;
    const rows = Math.ceil(tiles.length / cols);
    ensure(rows * 26 + 6);
    tiles.forEach((t, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = MARGIN + col * (tw + gap);
      const ty = y + row * 26;
      rgb(doc, C.white);
      doc.roundedRect(x, ty, tw, 23, 2.5, 2.5, "F");
      rgb(doc, C.line);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, ty, tw, 23, 2.5, 2.5, "S");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      rgb(doc, C.violet);
      doc.text(t.k.toUpperCase(), x + 4, ty + 7);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      rgb(doc, C.ink);
      const lines = wrap(t.v, tw - 8, 8);
      doc.text(lines[0]!, x + 4, ty + 14);
      if (lines[1]) doc.text(lines[1], x + 4, ty + 19);
    });
    y += rows * 26 + 4;
  }

  if (objectives.length) {
    y += 2;
    kicker("OBJECTIFS PÉDAGOGIQUES");
    h1("À l'issue de la formation");
    const colW = (CONTENT_W - 4) / 2;
    const objH = 22;
    objectives.forEach((obj, i) => {
      if (i % 2 === 0) ensure(objH + 4);
      const col = i % 2;
      const x = MARGIN + col * (colW + 4);
      if (col === 0 && i > 0) y += objH + 3;
      rgb(doc, C.white);
      doc.roundedRect(x, y, colW, objH, 2.5, 2.5, "F");
      rgb(doc, C.violet);
      doc.circle(x + 6, y + 7, 3, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      rgb(doc, C.white);
      doc.text(String(i + 1), x + 6, y + 8.2, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      rgb(doc, C.ink);
      const lines = wrap(obj, colW - 16, 8);
      doc.text(lines.slice(0, 3), x + 12, y + 7);
    });
    if (objectives.length) y += objH + 8;
  }

  if (skills.length) {
    kicker("COMPÉTENCES VISÉES");
    y += 1;
    let cx = MARGIN;
    let cy = y;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    for (const skill of skills) {
      const w = Math.min(CONTENT_W, doc.getTextWidth(skill) + 10);
      if (cx + w > MARGIN + CONTENT_W) {
        cx = MARGIN;
        cy += 8;
      }
      ensure(10);
      rgb(doc, C.tile);
      doc.roundedRect(cx, cy - 4.5, w, 7, 3.5, 3.5, "F");
      rgb(doc, C.ink);
      doc.text(skill, cx + 5, cy);
      cx += w + 2.5;
    }
    y = cy + 8;
  }

  if (audience.length || prereqs.length) {
    ensure(28);
    const colW = (CONTENT_W - 4) / 2;
    const drawList = (title: string, items: string[], x: number) => {
      rgb(doc, C.white);
      doc.roundedRect(x, y, colW, 32, 2.5, 2.5, "F");
      rgb(doc, C.line);
      doc.roundedRect(x, y, colW, 32, 2.5, 2.5, "S");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      rgb(doc, C.violet);
      doc.text(title.toUpperCase(), x + 4, y + 7);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      rgb(doc, C.ink);
      items.slice(0, 3).forEach((item, i) => {
        doc.text(`· ${item}`, x + 4, y + 14 + i * 5);
      });
    };
    if (audience.length) drawList("Pour qui", audience, MARGIN);
    if (prereqs.length) drawList("Prérequis", prereqs, audience.length ? MARGIN + colW + 4 : MARGIN);
    y += 38;
  }

  const hasProgram = (course.program_structure ?? []).some((s) => s.chapters?.length || s.title);
  if (hasProgram) {
    kicker("PROGRAMME DÉTAILLÉ");
    h1("Journée par journée");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    rgb(doc, C.muted);
    doc.text("Horaires indicatifs, ajustés avec vous.", MARGIN, y);
    y += 6;

    days.forEach((daySlots, dayNum) => {
      const ordered = [...daySlots].sort((a, b) =>
        a.part === b.part ? 0 : a.part === "matin" ? -1 : 1,
      );
      const themes = ordered
        .flatMap((s) => s.sections.map((sec) => sec.title.trim()))
        .filter(Boolean);
      const subtitle = [...new Set(themes)].join(" · ");
      ensure(20);
      rgb(doc, C.navy);
      doc.roundedRect(MARGIN, y, CONTENT_W, 12, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      rgb(doc, C.white);
      doc.text(`Jour ${dayNum}`, MARGIN + 4, y + 8);
      if (subtitle) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        const clipped = wrap(subtitle, CONTENT_W - 28, 8)[0]!;
        doc.text(clipped, PAGE.w - MARGIN - 4, y + 8, { align: "right" });
      }
      y += 16;

      for (const slot of ordered) {
        const seq = sequencesForSlot(slot);
        const halfTitle =
          slot.part === "matin" ? "Matin — 9h00 – 12h30" : "Après-midi — 13h30 – 17h00";
        const theme =
          slot.sections[0]?.title?.trim() ||
          (slot.part === "matin" ? "Matin — à préciser" : "Après-midi — à préciser");
        ensure(18);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        rgb(doc, C.ink);
        doc.text(theme, MARGIN, y);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        rgb(doc, C.muted);
        doc.text(halfTitle, PAGE.w - MARGIN, y, { align: "right" });
        y += 6;

        for (const s of seq) {
          const detailLines = s.details ? wrap(s.details, CONTENT_W - 22, 8) : [];
          const h = 8 + detailLines.length * 4;
          ensure(h + 2);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8);
          rgb(doc, C.violet);
          doc.text(s.time, MARGIN, y);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          rgb(doc, C.ink);
          doc.text(s.title, MARGIN + 18, y);
          y += 5;
          if (detailLines.length) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            rgb(doc, C.muted);
            for (const line of detailLines) {
              ensure(5);
              doc.text(line, MARGIN + 18, y);
              y += 4;
            }
          }
          y += 2;
        }
        y += 3;
      }
    });
  }

  if (evalItems.length) {
    kicker("SUIVI ET ÉVALUATION");
    h1("Comment on mesure");
    const gap = 4;
    const ew = (CONTENT_W - gap * (evalItems.length - 1)) / evalItems.length;
    const eh = 42;
    ensure(eh + 4);
    evalItems.forEach((item, i) => {
      const x = MARGIN + i * (ew + gap);
      rgb(doc, C.white);
      doc.roundedRect(x, y, ew, eh, 2.5, 2.5, "F");
      rgb(doc, C.line);
      doc.roundedRect(x, y, ew, eh, 2.5, 2.5, "S");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      rgb(doc, C.violet);
      doc.text(item.kicker.toUpperCase(), x + 4, y + 7);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      rgb(doc, C.ink);
      doc.text(item.title, x + 4, y + 14);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      rgb(doc, C.muted);
      doc.text(wrap(item.body, ew - 8, 7.5).slice(0, 5), x + 4, y + 21);
    });
    y += eh + 8;
  }

  /* Infos + tarif + suite */
  kicker("INFORMATIONS PRATIQUES");
  h1("L'essentiel");
  const lieu = formats.some((f) => /présentiel/i.test(f))
    ? formats.some((f) => /distanciel/i.test(f))
      ? "Présentiel ou distanciel, à préciser ensemble"
      : "Dans vos locaux"
    : formats.some((f) => /distanciel/i.test(f))
      ? "À distance"
      : null;
  const practical: Array<{ k: string; v: string }> = [];
  if (lieu) practical.push({ k: "Lieu", v: lieu });
  practical.push({ k: "Dates", v: "À fixer ensemble" });
  practical.push({
    k: "Horaires",
    v: "9h00 – 12h30 / 13h30 – 17h00 · indicatifs, 7 h / jour",
  });
  if (trainer) practical.push({ k: "Formateur", v: trainer });
  practical.push({
    k: "Accessibilité",
    v: course.handicap_referent?.trim() || QUALIOPI_HANDICAP_REFERENT_SHORT,
  });

  ensure(practical.length * 8 + 4);
  for (const row of practical) {
    ensure(8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    rgb(doc, C.muted);
    doc.text(row.k.toUpperCase(), MARGIN, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    rgb(doc, C.ink);
    const lines = wrap(row.v, CONTENT_W - 38, 9);
    doc.text(lines[0]!, MARGIN + 36, y);
    y += 7;
  }
  y += 4;

  if (hasPrice && tva != null && ttc != null) {
    kicker("TARIF");
    h1("Investissement");
    const priceLines = [
      {
        k: daysCount
          ? `Formation intra (${daysCount} jour${daysCount > 1 ? "s" : ""})`
          : "Formation intra",
        v: formatPriceHtPdf(Number(ht)),
      },
      { k: "TVA 20 %", v: formatPriceHtPdf(tva) },
      { k: "Total TTC", v: formatPriceHtPdf(ttc) },
    ];
    ensure(priceLines.length * 9 + 8);
    for (const row of priceLines) {
      doc.setFont("helvetica", row.k.startsWith("Total") ? "bold" : "normal");
      doc.setFontSize(10);
      rgb(doc, C.ink);
      doc.text(row.k, MARGIN, y);
      doc.text(row.v, PAGE.w - MARGIN, y, { align: "right" });
      y += 7;
    }
    y += 3;
    if (isOpcoFundable(course)) {
      ensure(18);
      rgb(doc, C.white);
      doc.roundedRect(MARGIN, y, CONTENT_W, 16, 2, 2, "F");
      rgb(doc, C.line);
      doc.roundedRect(MARGIN, y, CONTENT_W, 16, 2, 2, "S");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      rgb(doc, C.violet);
      doc.text("OPCO", MARGIN + 4, y + 6);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      rgb(doc, C.ink);
      doc.text(
        "Éligible à une prise en charge OPCO. Nous vous accompagnons dans le montage du dossier.",
        MARGIN + 4,
        y + 12,
      );
      y += 20;
    }
  }

  kicker("ET ENSUITE");
  h1("Proposition, devis, convention");
  const steps = [
    { n: "1", t: "Proposition", d: "Validation ou demande de modification du programme." },
    { n: "2", t: "Acceptation", d: "Vous confirmez la formation. Ce n’est pas un devis." },
    { n: "3", t: "Devis", d: "Obligatoire : seul le devis Byound fait foi." },
    { n: "4", t: "Convention", d: "Envoyée après accord sur le devis." },
  ];
  ensure(40);
  const sw = (CONTENT_W - 12) / 4;
  steps.forEach((s, i) => {
    const x = MARGIN + i * (sw + 4);
    rgb(doc, C.white);
    doc.roundedRect(x, y, sw, 32, 2.5, 2.5, "F");
    rgb(doc, C.violet);
    doc.circle(x + 6, y + 7, 3.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    rgb(doc, C.white);
    doc.text(s.n, x + 6, y + 8.2, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    rgb(doc, C.ink);
    doc.text(s.t, x + 12, y + 8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    rgb(doc, C.muted);
    doc.text(wrap(s.d, sw - 8, 7.5), x + 4, y + 16);
  });
  y += 38;

  ensure(42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  rgb(doc, C.muted);
  ensure(8);
  doc.text(
    "Cette plaquette présente le programme. Elle n’a pas valeur de devis.",
    MARGIN,
    y,
  );
  y += 8;

  kicker("ACCORD SUR LE PROGRAMME");
  rgb(doc, C.white);
  doc.roundedRect(MARGIN, y, CONTENT_W, 38, 2.5, 2.5, "F");
  rgb(doc, C.line);
  doc.roundedRect(MARGIN, y, CONTENT_W, 38, 2.5, 2.5, "S");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  rgb(doc, C.muted);
  doc.text("Cachet et signature", MARGIN + 6, y + 8);
  doc.text("Nom, fonction et date", MARGIN + CONTENT_W / 2 + 4, y + 8);
  rgb(doc, C.line);
  doc.line(MARGIN + 6, y + 28, MARGIN + CONTENT_W / 2 - 8, y + 28);
  doc.line(MARGIN + CONTENT_W / 2 + 4, y + 28, PAGE.w - MARGIN - 6, y + 28);

  const legalBits = [
    BYOUND_COMPANY.legal_name,
    BYOUND_COMPANY.siret ? `SIRET ${BYOUND_COMPANY.siret}` : null,
    BYOUND_COMPANY.nda ? `NDA ${BYOUND_COMPANY.nda}` : null,
    BYOUND_COMPANY.vat_intra ? `TVA ${BYOUND_COMPANY.vat_intra}` : null,
    companyPostalAddress(),
    BYOUND_COMPANY.email,
    "www.byound.fr",
  ].filter(Boolean);
  const legal = legalBits.join(" — ");
  const pages = doc.getNumberOfPages();
  for (let p = 2; p <= pages; p += 1) {
    doc.setPage(p);
    rgb(doc, C.cream);
    doc.rect(0, PAGE.h - FOOTER_H, PAGE.w, FOOTER_H, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    rgb(doc, C.muted);
    const foot = wrap(
      `${legal}${validUntil ? ` — Valable jusqu'au ${validUntil}` : ""} — Document confidentiel`,
      CONTENT_W,
      6.5,
    );
    doc.text(foot[0]!, MARGIN, PAGE.h - 8);
    doc.setFont("helvetica", "bold");
    doc.text(`${org}  ·  ${p} / ${pages}`, PAGE.w - MARGIN, PAGE.h - 8, { align: "right" });
  }

  return Buffer.from(doc.output("arraybuffer"));
}

export function proposalPdfFilename(course: SurMesureCourse): string {
  const slug = course.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const day = new Date().toISOString().slice(0, 10);
  return `Plaquette-${slug || "formation"}-${day}.pdf`;
}
