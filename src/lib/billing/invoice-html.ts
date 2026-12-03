import { vatLegalMention, type VatMode } from "@/lib/billing/amounts";
import { installmentLabel, type BuyerKind, type InvoiceInstallment } from "@/lib/billing/installments";
import {
  BYOUND_COMPANY,
  companyPostalAddress,
  formatNda,
  ndaActivityDeclaration,
  type CompanyIdentity,
} from "@/lib/company";
import type { DossierDocContext } from "@/lib/formation-documents/context";
import { NEO_BANK_DOC_CSS } from "@/lib/formation-documents/neo-bank-doc-css";
import { formatPostalAddress } from "@/lib/formation-documents/postal-address";
import {
  formatDateAdmin,
  formatDatesShort,
  formatDuration,
  formatHours,
  slotsFromDocContext,
} from "@/lib/formation-documents/session-dates";
import {
  btocCommercialKind,
  btocInvoiceCommercialMention,
} from "@/lib/control/btoc-commercial";
import { formatEuro } from "@/lib/money/format-euro";

function esc(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function orPrecise(value: string | null | undefined): string {
  const v = String(value || "").trim();
  return v || "À préciser";
}

function formatSiret(raw: string | null | undefined): string {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length !== 14) return d || "—";
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, "$1 $2 $3 $4");
}

function modalityPills(ctx: DossierDocContext): string[] {
  const pills: string[] = [];
  if (ctx.dossier.modality_intra_inter === "intra") pills.push("Intra-entreprise");
  else if (ctx.dossier.modality_intra_inter === "inter") pills.push("Inter-entreprises");
  const m = (ctx.dossier.modality_presence || "").toLowerCase();
  if (m.includes("distan")) pills.push("Distanciel");
  else if (m.includes("mixte") || m.includes("hybride")) pills.push("Hybride");
  else pills.push("Présentiel");
  if (pills.length === 0) pills.push("Formation");
  return pills;
}

export type InvoiceHtmlInput = {
  number: string;
  issuedAt: Date;
  dueAt: Date | null;
  quoteNumber?: string | null;
  buyerKind: BuyerKind;
  installment: InvoiceInstallment;
  vatMode: VatMode;
  preview?: boolean;
  company?: CompanyIdentity;
};

export function buildFactureHtmlDocument(ctx: DossierDocContext, input: InvoiceHtmlInput): string {
  const company = input.company ?? BYOUND_COMPANY;
  const title =
    ctx.course?.title || ctx.dossier.course_title || ctx.session?.title || "Formation professionnelle";
  const slots = slotsFromDocContext(ctx.slots);
  const pills = modalityPills(ctx)
    .map((p) => `<span class="pill">${esc(p)}</span>`)
    .join("");
  const duration = orPrecise(ctx.course?.duration?.trim() || (slots.length ? formatDuration(slots) : ""));
  const dates = orPrecise(slots.length ? formatDatesShort(slots) : "");
  const location = orPrecise(ctx.session?.location_label || "");
  const participants = ctx.participants.length > 0 ? String(ctx.participants.length) : "À préciser";
  const commercialKind = btocCommercialKind({
    origin: "assignee",
    dossierNotes: ctx.dossier.notes ?? null,
  });
  const commercialMention = btocInvoiceCommercialMention(commercialKind);
  const inst = input.installment;
  const vatRatePct = inst.htCents > 0 && inst.tvaCents > 0 ? Math.round((inst.tvaCents / inst.htCents) * 100) : null;
  const mention = vatLegalMention(input.vatMode);
  const buyerLabel = input.buyerKind === "particulier" ? "Particulier" : "Professionnel";
  const lineLabel = installmentLabel(inst.kind, inst.shareBps);
  const due = input.dueAt ? formatDateAdmin(input.dueAt) : "—";
  const hours = slots.length ? formatHours(slots) : "";
  const whoItems = [
    ctx.dossier.contact_name ? `Client : ${ctx.dossier.contact_name}` : null,
    ctx.organization.name ? `Organisation : ${ctx.organization.name}` : null,
    ctx.course?.audience?.length ? `Public : ${ctx.course.audience.join(", ")}` : null,
    ctx.participants.length
      ? `Stagiaires : ${ctx.participants.map((p) => p.name).filter(Boolean).join(", ")}`
      : null,
  ].filter(Boolean) as string[];
  const whatItems = [
    ctx.course?.short_description || null,
    duration !== "À préciser" ? `Durée : ${duration}` : null,
    ctx.course?.level ? `Niveau : ${ctx.course.level}` : null,
    inst.quoteTtcCents > 0 ? `Prix formation : ${formatEuro(inst.quoteTtcCents)} TTC` : null,
  ].filter(Boolean) as string[];
  const whereItems = [
    location !== "À préciser" ? location : null,
    ...ctx.slots.map((s) => s.location_label).filter((v, i, arr) => v && arr.indexOf(v) === i),
  ].filter(Boolean) as string[];
  const howItems = [
    ...modalityPills(ctx),
    dates !== "À préciser" ? `Dates : ${dates}` : null,
    hours ? `Horaires : ${hours}` : null,
    ctx.dossier.funding_type ? `Financement : ${ctx.dossier.funding_type}` : null,
  ].filter(Boolean) as string[];
  const objectives = (ctx.course?.objectives ?? []).filter(Boolean);
  const program = ctx.course?.program_structure ?? [];

  function listBlock(title: string, items: string[]) {
    if (!items.length) return "";
    return `<div class="box"><h4>${esc(title)}</h4><ul>${items
      .map((item) => `<li>${esc(item)}</li>`)
      .join("")}</ul></div>`;
  }

  const programHtml = program.length
    ? `<div class="program box">
        <h4>Contenu</h4>
        ${program
          .map((section) => {
            const chapters = (section.chapters ?? [])
              .map((ch) => ch.title)
              .filter(Boolean)
              .join(" · ");
            return `<div class="program-sec"><strong>${esc(section.title)}</strong>${
              section.description ? `<div class="muted small">${esc(section.description)}</div>` : ""
            }${chapters ? `<div class="muted small">${esc(chapters)}</div>` : ""}</div>`;
          })
          .join("")}
      </div>`
    : objectives.length
      ? `<div class="program box"><h4>Contenu</h4><ul>${objectives
          .map((o) => `<li>${esc(o)}</li>`)
          .join("")}</ul></div>`
      : "";

  return `
<style>
${NEO_BANK_DOC_CSS}
</style>
<div class="page">
  <div class="row">
    <div class="brand">
      <div class="logo">B</div>
      <div class="brand-name">Byound</div>
    </div>
    <div class="right">
      <p class="h-devis">Facture</p>
      <div class="meta">N° ${esc(input.number)} · émise le ${esc(formatDateAdmin(input.issuedAt))}</div>
      <div class="badge">${esc(buyerLabel)}${input.preview ? " · Aperçu" : ""}</div>
    </div>
  </div>

  <div class="hero">
    <div class="hero-label">${esc(lineLabel)} TTC</div>
    <div class="hero-amount">${esc(formatEuro(inst.ttcCents))}</div>
    <div class="hero-title">${esc(title)}</div>
    <div class="mini">
      <div><div class="lbl">Montant HT</div><div class="val">${esc(formatEuro(inst.htCents))}</div></div>
      <div><div class="lbl">TVA${vatRatePct != null ? ` ${vatRatePct} %` : ""}</div><div class="val">${esc(formatEuro(inst.tvaCents))}</div></div>
      ${
        inst.kind === "deposit"
          ? `<div><div class="lbl">Reste à facturer</div><div class="val">${esc(formatEuro(inst.remainingTtcCents))}</div></div>`
          : `<div><div class="lbl">Échéance</div><div class="val">${esc(due)}</div></div>`
      }
    </div>
  </div>

  <div class="cards">
    <div class="card">
      <h3>Émis par</h3>
      <p><strong>${esc(company.legal_name)}</strong></p>
      <p>${esc(company.legal_form)}</p>
      <p>${esc(companyPostalAddress(company))}</p>
      <p>SIRET ${esc(formatSiret(company.siret))}</p>
      <p>TVA ${esc(company.vat_intra)}</p>
      <p>NDA ${esc(formatNda(company.nda))}</p>
    </div>
    <div class="card">
      <h3>Pour</h3>
      <p><strong>${esc(ctx.dossier.contact_name || ctx.organization.name)}</strong></p>
      ${ctx.dossier.contact_name ? `<p>${esc(ctx.organization.name)}</p>` : ""}
      <p>${esc(formatPostalAddress(ctx.organization) || "—")}</p>
      ${
        input.buyerKind === "professionnel"
          ? `<p>SIRET ${esc(formatSiret(ctx.organization.siret))}</p>`
          : `<p>Client particulier</p>`
      }
    </div>
  </div>

  <div class="section">
    <div class="section-title">${esc(title)}</div>
    <div class="pills">${pills}<span class="pill">${esc(lineLabel)}</span></div>
    <div class="facts">
      <div class="fact"><div class="lbl">Durée</div><div class="val ${duration === "À préciser" ? "empty" : ""}">${esc(duration)}</div></div>
      <div class="fact"><div class="lbl">Dates</div><div class="val ${dates === "À préciser" ? "empty" : ""}">${esc(dates)}</div></div>
      <div class="fact"><div class="lbl">Lieu</div><div class="val ${location === "À préciser" ? "empty" : ""}">${esc(location)}</div></div>
      <div class="fact"><div class="lbl">Devis</div><div class="val">${esc(input.quoteNumber || "—")}</div></div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Désignation</th>
          <th class="num">Qté</th>
          <th class="num">Prix unit. TTC</th>
          <th class="num">TVA</th>
          <th class="num">Total TTC</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${esc(title)}</strong>
            <div class="muted small">${esc(lineLabel)}${
              inst.kind === "deposit"
                ? ` · total formation ${esc(formatEuro(inst.quoteTtcCents))} TTC`
                : ""
            }${commercialMention ? ` · ${esc(commercialMention)}` : ""}</div>
          </td>
          <td class="num">${esc(String(Math.max(1, ctx.participants.length || 1)))}</td>
          <td class="num">${esc(formatEuro(inst.ttcCents))}</td>
          <td class="num">${esc(vatRatePct != null ? `${vatRatePct} %` : "—")}</td>
          <td class="num">${esc(formatEuro(inst.ttcCents))}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-box">
        <div class="line"><span class="muted">Total HT</span><span>${esc(formatEuro(inst.htCents))}</span></div>
        <div class="line"><span class="muted">TVA</span><span>${esc(formatEuro(inst.tvaCents))}</span></div>
        <div class="ttc"><span>Total TTC</span><span>${esc(formatEuro(inst.ttcCents))}</span></div>
      </div>
    </div>
  </div>

  <div class="qqoc">
    ${listBlock("Qui", whoItems)}
    ${listBlock("Quoi", whatItems)}
    ${listBlock("Où", whereItems)}
    ${listBlock("Comment", howItems)}
  </div>
  ${
    objectives.length && program.length
      ? `<div class="box" style="margin-top:10px"><h4>Objectifs</h4><ul>${objectives
          .map((o) => `<li>${esc(o)}</li>`)
          .join("")}</ul></div>`
      : ""
  }
  ${programHtml}

  <div class="two">
    <div class="box">
      <h4>Comptabilisation</h4>
      <p class="muted">${esc(commercialMention ?? "")} Le chiffre d’affaires est comptabilisé à la création de cette facture (${esc(formatEuro(inst.ttcCents))} TTC).${
        inst.kind === "deposit"
          ? ` Le solde ${esc(formatEuro(inst.remainingTtcCents))} TTC sera facturé plus tard.`
          : ""
      }</p>
    </div>
    <div class="box">
      <h4>Conditions</h4>
      <p class="muted">Règlement par virement à réception. Échéance ${esc(due)}.${
        mention ? ` ${esc(mention)}` : ""
      }</p>
    </div>
  </div>

  <div class="footer">
    <div>${esc(company.legal_name)} · SIRET ${esc(formatSiret(company.siret))} · TVA ${esc(company.vat_intra)} · ${esc(companyPostalAddress(company))}</div>
    <div>${esc(ndaActivityDeclaration(company.nda))}</div>
    <div>Page 1 / 1</div>
  </div>
</div>`;
}
