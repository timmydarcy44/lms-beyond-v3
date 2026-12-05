import { vatLegalMention, type VatMode } from "@/lib/billing/amounts";
import { installmentLabel, type BuyerKind, type InvoiceInstallment } from "@/lib/billing/installments";
import {
  BYOUND_COMPANY,
  companyPostalAddress,
  ndaActivityDeclaration,
  type CompanyIdentity,
} from "@/lib/company";
import type { DossierDocContext } from "@/lib/formation-documents/context";
import { formatPostalAddress } from "@/lib/formation-documents/postal-address";
import {
  formatDatesShort,
  formatDuration,
  slotsFromDocContext,
} from "@/lib/formation-documents/session-dates";
import { byoundLogoImgHtml } from "@/lib/brand/logo-data-url";
import { formatEuro } from "@/lib/money/format-euro";

const INK = "#0B0D17";
const MUTED = "#6E7385";
const LIGHT = "#A3A7B5";
const VIOLET = "#6E5BFF";
const SOFT = "#F5F5F7";
const HAIR = "#E8E8ED";

function esc(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatSiret(raw: string | null | undefined): string | null {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length !== 14) return null;
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, "$1 $2 $3 $4");
}

function formatSiren(raw: string | null | undefined): string | null {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 14) return d.slice(0, 9).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
  if (d.length !== 9) return null;
  return d.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
}

function formatHoursFr(value: number): string {
  const rounded = Math.round(value * 2) / 2;
  if (Number.isInteger(rounded)) return String(rounded);
  return String(rounded).replace(".", ",");
}

/** Date type gabarit : « 2 déc. 2026 », « 1er janv. 2027 ». */
export function formatInvoiceDateFr(d: Date): string {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatToParts(d);
  const day = Number(parts.find((p) => p.type === "day")?.value || 0);
  const month = parts.find((p) => p.type === "month")?.value || "";
  const year = parts.find((p) => p.type === "year")?.value || "";
  const dayLabel = day === 1 ? "1er" : String(day);
  return `${dayLabel} ${month} ${year}`.replace(/\s+/g, " ").trim();
}

function modalityLine(ctx: DossierDocContext): string | null {
  const bits: string[] = [];
  const m = (ctx.dossier.modality_presence || "").toLowerCase();
  if (m.includes("distan")) bits.push("Distanciel");
  else if (m.includes("mixte") || m.includes("hybride")) bits.push("Hybride");
  else if (ctx.dossier.modality_presence) bits.push("Présentiel");
  if (ctx.dossier.modality_intra_inter === "intra") bits.push("intra-entreprise");
  else if (ctx.dossier.modality_intra_inter === "inter") bits.push("inter-entreprises");
  return bits.length ? bits.join(" · ") : null;
}

function fundingLine(ctx: DossierDocContext, isOpco: boolean): string | null {
  if (isOpco) return ctx.organization.opco_name
    ? `OPCO · subrogation · ${ctx.organization.opco_name}`
    : "OPCO · subrogation";
  if (ctx.dossier.funding_type === "entreprise") return "Entreprise";
  if (ctx.dossier.funding_type === "cpf") return "CPF";
  if (ctx.dossier.funding_type === "particulier") return "Particulier";
  const raw = String(ctx.dossier.funding_type || "").trim();
  return raw || null;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  return parts
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

function kv(label: string, value: string | null | undefined): string {
  const v = String(value || "").trim();
  if (!v) return "";
  return `<div><div class="lab">${esc(label)}</div><div class="val">${esc(v)}</div></div>`;
}

export type InvoiceAttendee = {
  name: string;
  plannedHours: number | null;
  realizedHours: number | null;
  note?: string | null;
};

export type InvoiceBank = {
  iban: string | null;
  bic: string | null;
  holder: string | null;
};

export type InvoiceSubrogation = {
  entreprise: string;
  siren: string | null;
  dossier: string | null;
};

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
  paid?: boolean;
  paidAt?: Date | null;
  bank?: InvoiceBank | null;
  attendees?: InvoiceAttendee[];
  conventionLabel?: string | null;
  subrogation?: InvoiceSubrogation | null;
  billedToOpcoName?: string | null;
  dueDays?: number;
};

export function wrapPrintHtml(css: string, body: string): string {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="color-scheme" content="light"><style>
html,body{margin:0;background:#fff;color:#0B0D17;color-scheme:light;}
${css}
</style></head><body>${body}</body></html>`;
}

const CSS = `
@page { size: A4; margin: 12mm 13mm 15mm; }
* { box-sizing: border-box; }
.page { background:#fff; color: ${INK}; font-family: Manrope, Inter, -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 9.5pt; font-variant-numeric: tabular-nums; letter-spacing: -0.05px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.lab { font-size: 7.5pt; font-weight: 700; color: ${MUTED}; letter-spacing: 0.2px; }
.val { font-size: 10pt; font-weight: 700; margin-top: 2px; line-height: 1.35; }
.h { font-size: 13pt; font-weight: 800; letter-spacing: -0.4px; }
.sec { padding: 3.4mm 0; border-top: 1px solid ${HAIR}; break-inside: avoid; }
.row { display: flex; align-items: center; gap: 12px; }
.avoid { break-inside: avoid; }
`;

export function buildFactureHtmlDocument(ctx: DossierDocContext, input: InvoiceHtmlInput): string {
  const company = input.company ?? BYOUND_COMPANY;
  const title =
    ctx.course?.title || ctx.dossier.course_title || ctx.session?.title || "Formation professionnelle";
  const slots = slotsFromDocContext(ctx.slots);
  const inst = input.installment;
  const paid = Boolean(input.paid);
  const dejaRegle = Math.max(0, inst.quoteTtcCents - inst.remainingTtcCents - inst.ttcCents);
  const net = Math.max(0, inst.ttcCents);
  const due = input.dueAt ? formatInvoiceDateFr(input.dueAt) : null;
  const issued = formatInvoiceDateFr(input.issuedAt);
  const vatRatePct = inst.htCents > 0 && inst.tvaCents > 0 ? Math.round((inst.tvaCents / inst.htCents) * 100) : 0;
  const mention = vatLegalMention(input.vatMode);
  const isOpco = Boolean(
    input.subrogation ||
      ctx.dossier.funding_type === "opco" ||
      (ctx.organization.opco_name && String(ctx.dossier.funding_type || "").toLowerCase().includes("opco")),
  );
  const opcoName = String(input.billedToOpcoName || ctx.organization.opco_name || "").trim();
  const billOpco = isOpco && Boolean(opcoName);
  const destinataireLabel = billOpco ? "Facturé à (OPCO)" : "Facturé à";
  const clientName = billOpco ? opcoName : ctx.organization.name || ctx.dossier.contact_name || "";
  const clientLines: string[] = [];
  if (!billOpco) {
    const addr = formatPostalAddress(ctx.organization);
    if (addr) clientLines.push(addr);
    const siren = formatSiren(ctx.organization.siren || ctx.organization.siret);
    if (siren) clientLines.push(`SIREN ${siren}`);
    if (input.buyerKind === "professionnel") {
      const siret = formatSiret(ctx.organization.siret);
      if (siret) clientLines.push(`SIRET ${siret}`);
    }
  }
  const sub = input.subrogation;
  const duration =
    ctx.course?.duration?.trim() || (slots.length ? formatDuration(slots) : "") || null;
  const dates = slots.length ? formatDatesShort(slots) || null : null;
  const location = ctx.session?.location_label?.trim() || null;
  const modality = modalityLine(ctx);
  const funding = fundingLine(ctx, isOpco);
  const lineKind = installmentLabel(inst.kind, inst.shareBps);
  const attendees = (input.attendees?.length ? input.attendees : ctx.participants.map((p) => ({
    name: p.name,
    plannedHours: null as number | null,
    realizedHours: null as number | null,
    note: null,
  }))).filter((a) => a.name.trim());
  const hoursKnown = attendees.some((a) => a.plannedHours != null && a.realizedHours != null);
  const totReal = hoursKnown
    ? attendees.reduce((s, a) => s + (a.realizedHours ?? 0), 0)
    : null;
  const siret = formatSiret(company.siret);
  const dueDays = input.dueDays && input.dueDays > 0 ? input.dueDays : 30;
  const bank = input.bank;
  const iban = bank?.iban?.replace(/\s+/g, "") ? bank.iban : null;
  const holder = bank?.holder?.trim() || company.legal_name;
  const st = paid
    ? { label: "Payée", bg: "#6BE39B", fg: "#0B2A18" }
    : { label: "À régler", bg: "#FFD66B", fg: "#3A2800" };

  const hero = `
  <div class="avoid" style="border-radius:22px;padding:6mm 8mm;color:#FFF;background:radial-gradient(circle at 100% 0%, #6E5BFF66 0, transparent 55%),linear-gradient(145deg,#0B0D17 0%,#16153F 60%,#2B1E8F 100%)">
    <div class="row" style="justify-content:space-between">
      ${byoundLogoImgHtml({ variant: "blanc", heightPx: 40 })}
      <span style="font-size:8.5pt;color:#B9BCD6">Facture <b style="color:#FFF">${esc(input.number)}</b> · ${esc(issued)}${input.preview ? " · Aperçu" : ""}</span>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:5mm;gap:10mm">
      <div>
        <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${st.bg};color:${st.fg};font-size:8pt;font-weight:800">${esc(st.label)}</span>
        <div style="font-size:34pt;font-weight:800;letter-spacing:-1.6px;line-height:1;margin-top:7px">${esc(formatEuro(net))}</div>
        <div style="font-size:10pt;color:#C9CCE2;margin-top:6px">${
          paid && input.paidAt
            ? `réglée le ${esc(formatInvoiceDateFr(input.paidAt))}`
            : due
              ? `à régler avant le ${esc(due)}`
              : ""
        }</div>
      </div>
      <div style="text-align:right;max-width:70mm">
        <div style="font-size:7.5pt;font-weight:700;color:#9EA3C4">${esc(destinataireLabel)}</div>
        ${clientName ? `<div style="font-size:12pt;font-weight:800;margin-top:3px">${esc(clientName)}</div>` : ""}
        ${clientLines.map((x) => `<div style="font-size:8.3pt;color:#C9CCE2;line-height:1.45">${esc(x)}</div>`).join("")}
        ${
          sub
            ? `<div style="margin-top:6px;display:inline-block;text-align:left;padding:6px 10px;border-radius:10px;background:#FFFFFF1A;font-size:7.8pt;line-height:1.45;color:#E4E6F5">↻ <b>Subrogation</b> pour le compte de <b>${esc(sub.entreprise)}</b>${
                sub.siren ? `<br>SIREN ${esc(sub.siren)}` : ""
              }${sub.dossier ? ` · dossier ${esc(sub.dossier)}` : ""}</div>`
            : ""
        }
      </div>
    </div>
  </div>`;

  const facts = [
    kv("Convention", input.conventionLabel),
    kv("Dates", dates),
    kv("Durée", duration),
    kv("Modalité", modality),
    kv("Lieu", location),
    kv("Financement", funding),
  ]
    .filter(Boolean)
    .join("");

  const form = `
  <div class="sec" style="border-top:0;padding-top:5mm">
    <div class="lab" style="color:${VIOLET}">Formation</div>
    <div style="font-size:17pt;font-weight:800;letter-spacing:-.6px;margin:3px 0 3.5mm;line-height:1.15">${esc(title)}</div>
    ${facts ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3mm 6mm">${facts}</div>` : ""}
  </div>`;

  const stags = attendees.length
    ? `
  <div class="sec">
    <div class="row" style="justify-content:space-between;margin-bottom:2mm">
      <span class="h">Participants</span>
      ${
        totReal != null
          ? `<span style="font-size:8.5pt;color:${MUTED}">${esc(formatHoursFr(totReal))} h réalisées${hoursKnown ? " · conformes aux émargements signés" : ""}</span>`
          : `<span style="font-size:8.5pt;color:${MUTED}">${attendees.length} participant${attendees.length > 1 ? "s" : ""}</span>`
      }
    </div>
    ${attendees
      .map((s) => {
        const planned = s.plannedHours;
        const realized = s.realizedHours;
        const showBar = planned != null && planned > 0 && realized != null;
        const pct = showBar ? Math.min(100, (realized / planned) * 100) : 0;
        const full = showBar && pct >= 100;
        const ini = initials(s.name);
        return `<div class="row avoid" style="padding:4px 0">
          ${ini ? `<span style="width:26px;height:26px;border-radius:50%;background:${SOFT};font-size:8pt;font-weight:800;color:${MUTED};display:flex;align-items:center;justify-content:center;flex-shrink:0">${esc(ini)}</span>` : ""}
          <span style="width:48mm;font-size:9.5pt;font-weight:700">${esc(s.name)}${s.note ? `<div style="font-size:7.8pt;font-weight:600;color:${MUTED}">${esc(s.note)}</div>` : ""}</span>
          ${
            showBar
              ? `<span style="flex:1;height:6px;border-radius:6px;background:${HAIR}"><span style="display:block;width:${pct.toFixed(0)}%;height:6px;border-radius:6px;background:${full ? INK : VIOLET}"></span></span>
          <span style="width:26mm;text-align:right;font-size:9.5pt;font-weight:700">${esc(formatHoursFr(realized))} h <span style="color:${LIGHT};font-weight:600">/ ${esc(formatHoursFr(planned))} h</span></span>`
              : `<span style="flex:1"></span>`
          }
        </div>`;
      })
      .join("")}
  </div>`
    : "";

  const detailBits: string[] = [];
  if (lineKind) detailBits.push(lineKind);
  if (modality) detailBits.push(modality);
  if (duration) detailBits.push(duration);
  if (ctx.participants.length) {
    detailBits.push(
      `${ctx.participants.length} stagiaire${ctx.participants.length > 1 ? "s" : ""}`,
    );
  }
  const tvaLab = vatRatePct ? `TVA ${vatRatePct} %` : "TVA";
  const tvaVal = inst.tvaCents > 0 ? formatEuro(inst.tvaCents) : "Exonérée";
  const tl = (a: string, b: string, color = MUTED) =>
    `<div class="row" style="justify-content:space-between;padding:4px 0;font-size:9.5pt;color:${color}"><span>${esc(a)}</span><span>${esc(b)}</span></div>`;

  const detail = `
  <div class="sec">
    <div class="h" style="margin-bottom:1mm">Détail</div>
    <div class="row avoid" style="padding:2.5mm 0;align-items:flex-start;border-bottom:1px solid ${SOFT}">
      <div style="flex:1">
        <div style="font-size:10pt;font-weight:700">Formation « ${esc(title)} »</div>
        ${detailBits.length ? `<div style="font-size:8.3pt;color:${MUTED};margin-top:2px">${esc(detailBits.join(" · "))}</div>` : ""}
      </div>
      <div style="width:34mm;text-align:right;font-size:8.8pt;color:${MUTED}">1 forfait × ${esc(formatEuro(inst.htCents))}</div>
      <div style="width:28mm;text-align:right;font-size:10pt;font-weight:800">${esc(formatEuro(inst.htCents))}</div>
    </div>
    <div class="avoid" style="margin:2mm 0 0 auto;width:78mm">
      ${tl("Total HT", formatEuro(inst.htCents))}
      ${tl(tvaLab, tvaVal)}
      ${dejaRegle > 0 ? tl("Déjà réglé", `− ${formatEuro(dejaRegle)}`) : ""}
      <div class="row" style="justify-content:space-between;margin-top:3mm;padding-top:3mm;border-top:1.5px solid ${INK}">
        <span style="font-size:10.5pt;font-weight:800;color:${INK}">Total TTC</span>
        <span style="font-size:17pt;font-weight:800;letter-spacing:-.6px;color:${INK}">${esc(formatEuro(net))}</span>
      </div>
    </div>
  </div>`;

  const pay = iban
    ? `
  <div class="avoid" style="border-radius:18px;background:${SOFT};padding:4mm 6mm">
    <div class="h" style="font-size:11.5pt">Payer par virement</div>
    <div style="font-size:8.5pt;color:${MUTED};margin-top:2px">Indiquez la référence <b style="color:${INK}">${esc(input.number)}</b>${due ? ` · avant le ${esc(due)}` : ""}</div>
    <div style="display:grid;grid-template-columns:auto 1fr;gap:2mm 6mm;margin-top:2.5mm;font-size:9.3pt">
      <span class="lab" style="padding-top:2px">IBAN</span><span style="font-weight:700;letter-spacing:.6px">${esc(iban)}</span>
      ${bank?.bic ? `<span class="lab" style="padding-top:2px">BIC</span><span style="font-weight:700">${esc(bank.bic)}</span>` : ""}
      <span class="lab" style="padding-top:2px">Titulaire</span><span style="font-weight:700">${esc(holder)}</span>
    </div>
  </div>`
    : "";

  const legalBits: string[] = [company.legal_form].filter(Boolean);
  const foot = `
  <div class="avoid" style="margin-top:4mm;display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:5mm;font-size:6.9pt;color:${MUTED};line-height:1.5">
    <div>
      <div style="font-weight:800;color:${INK};font-size:7.6pt;margin-bottom:1px">${esc(company.legal_name)}</div>
      ${legalBits.length ? `${esc(legalBits.join(" "))}<br>` : ""}
      ${esc(companyPostalAddress(company))}<br>
      ${[siret ? `SIRET ${siret}` : null].filter(Boolean).join(" · ")}
    </div>
    <div>
      <div style="font-weight:800;color:${INK};font-size:7.6pt;margin-bottom:1px">Formation professionnelle</div>
      ${company.vat_intra ? `TVA intracom. ${esc(company.vat_intra)}<br>` : ""}
      ${esc(ndaActivityDeclaration(company.nda))}
    </div>
    <div>
      <div style="font-weight:800;color:${INK};font-size:7.6pt;margin-bottom:1px">Conditions</div>
      Prestation de services. Paiement à ${dueDays} jours, date de facture. Pas d’escompte pour paiement anticipé. Retard : pénalités au taux de trois fois le taux d’intérêt légal et indemnité forfaitaire de 40 € (art. L441-10 C. com.).
      ${mention ? `<div>${esc(mention)}</div>` : ""}
    </div>
  </div>`;

  return wrapPrintHtml(CSS, `<div class="page">${hero}${form}${stags}${detail}${pay}${foot}</div>`);
}
