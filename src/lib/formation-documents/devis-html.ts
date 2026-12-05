import { createHash } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { vatLegalMention, vatModeFromAmounts } from "@/lib/billing/amounts";
import { formatInvoiceDateFr, wrapPrintHtml } from "@/lib/billing/invoice-html";
import { byoundLogoImgHtml } from "@/lib/brand/logo-data-url";
import {
  BYOUND_COMPANY,
  assertCompanyReadyForQuote,
  companyPostalAddress,
  mergeOfSettingsIntoCompany,
  ndaActivityDeclaration,
  type CompanyIdentity,
} from "@/lib/company";
import type { DossierDocContext } from "@/lib/formation-documents/context";
import { formatPostalAddress } from "@/lib/formation-documents/postal-address";
import { buildQuoteDetailFromContext } from "@/lib/formation-documents/fill-devis-vault";
import { renderHtmlToPdf } from "@/lib/formation-documents/html-pdf";
import {
  formatDatesShort,
  formatDuration,
  slotsFromDocContext,
} from "@/lib/formation-documents/session-dates";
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

function kv(label: string, value: string | null | undefined): string {
  const v = String(value || "").trim();
  if (!v) return "";
  return `<div><div class="lab">${esc(label)}</div><div class="val">${esc(v)}</div></div>`;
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

export type DevisHtmlAcceptance = {
  signedAt: string;
  signerName: string;
  signerRole?: string | null;
  method?: string | null;
  emailedTo?: string | null;
  trackingId?: string | null;
  sealShort?: string | null;
};

export type DevisHtmlMeta = {
  quoteNumber: string;
  validUntilIso: string;
  issuedAtIso: string;
  company: CompanyIdentity;
  html: string;
};

export function buildDevisHtmlDocument(
  ctx: DossierDocContext,
  opts?: {
    company?: CompanyIdentity;
    validityDays?: number;
    acceptance?: DevisHtmlAcceptance | null;
    publicUrl?: string | null;
    issuedAt?: Date;
  },
): DevisHtmlMeta {
  const company = opts?.company ?? BYOUND_COMPANY;
  assertCompanyReadyForQuote(company);

  const issuedAt = opts?.issuedAt ?? new Date();
  const validityDays = opts?.validityDays ?? 30;
  const validUntil = new Date(issuedAt.getTime() + validityDays * 24 * 60 * 60 * 1000);
  const detail = buildQuoteDetailFromContext(ctx, { depositPercent: 30 });
  const slots = slotsFromDocContext(ctx.slots);
  const title =
    ctx.course?.title || ctx.dossier.course_title || ctx.session?.title || "Formation professionnelle";

  const ht = Math.max(0, Number(ctx.dossier.amount_ht_cents ?? 0));
  const tva = Math.max(0, Number(ctx.dossier.amount_tva_cents ?? 0));
  const ttc = Math.max(0, Number(ctx.dossier.amount_ttc_cents ?? ht + tva));
  const vatRatePct = ht > 0 && tva > 0 ? Math.round((tva / ht) * 100) : 0;
  const vatMode = vatModeFromAmounts(ht, tva);
  const mention = vatLegalMention(vatMode);
  const signed = Boolean(opts?.acceptance);
  const st = signed
    ? { label: "Signé", bg: "#6BE39B", fg: "#0B2A18" }
    : { label: "En attente de signature", bg: "#FFD66B", fg: "#3A2800" };

  const duration =
    ctx.course?.duration?.trim() || (slots.length ? formatDuration(slots) : "") || null;
  const dates = slots.length ? formatDatesShort(slots) || null : null;
  const location = ctx.session?.location_label?.trim() || null;
  const modality = modalityLine(ctx);
  const participantLabel =
    ctx.participants.length > 0
      ? `${ctx.participants.length} participant${ctx.participants.length > 1 ? "s" : ""}`
      : null;
  const resume = ctx.course?.short_description?.trim() || null;

  const clientName = ctx.organization.name || ctx.dossier.contact_name || "";
  const clientLines: string[] = [];
  const addr = formatPostalAddress(ctx.organization);
  if (addr) clientLines.push(addr);
  const siren = formatSiren(ctx.organization.siren || ctx.organization.siret);
  if (siren) clientLines.push(`SIREN ${siren}`);
  const siretClient = formatSiret(ctx.organization.siret);
  if (siretClient && !siren) clientLines.push(`SIRET ${siretClient}`);
  if (ctx.dossier.contact_name) {
    const att = ctx.participants[0]?.job_title
      ? `À l’attention de ${ctx.dossier.contact_name}, ${ctx.participants[0].job_title}`
      : `À l’attention de ${ctx.dossier.contact_name}`;
    clientLines.push(att);
  }

  const isOpco =
    ctx.dossier.funding_type === "opco" ||
    String(ctx.dossier.funding_type || "").toLowerCase().includes("opco") ||
    Boolean(ctx.dossier.opco_name || ctx.organization.opco_name);
  const opcoName = String(ctx.dossier.opco_name || ctx.organization.opco_name || "").trim();
  const financement = isOpco
    ? opcoName
      ? `Finançable par ${opcoName}. Byound vous aide à monter le dossier.`
      : "Finançable par votre OPCO. Byound vous aide à monter le dossier."
    : null;

  const inclus: Array<[string, string, string]> = [
    ["1", "Test de positionnement", "Avant la formation, pour adapter le contenu"],
    ["2", "Supports de formation", "Accessibles sur la plateforme Byound"],
    ["3", "Évaluation des acquis", "Mises en situation et quiz"],
    ["4", "Attestation de fin de formation", "Remise à chaque participant"],
    ["5", "Suivi après la formation", "Questionnaire de satisfaction à froid"],
  ];

  const siret = formatSiret(company.siret);
  const logo = byoundLogoImgHtml({ variant: "blanc", heightPx: 40 });

  const hero = `
  <div class="avoid" style="border-radius:22px;padding:6mm 8mm;color:#FFF;background:radial-gradient(circle at 100% 0%, #6E5BFF66 0, transparent 55%),linear-gradient(145deg,#0B0D17 0%,#16153F 60%,#2B1E8F 100%)">
    <div class="row" style="justify-content:space-between">
      ${logo}
      <span style="font-size:8.5pt;color:#B9BCD6">Devis <b style="color:#FFF">${esc(detail.quoteNumber)}</b> · ${esc(formatInvoiceDateFr(issuedAt))}</span>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:5mm;gap:10mm">
      <div>
        <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${st.bg};color:${st.fg};font-size:8pt;font-weight:800">${esc(st.label)}</span>
        <div style="font-size:34pt;font-weight:800;letter-spacing:-1.6px;line-height:1;margin-top:7px">${esc(formatEuro(ttc))}</div>
        <div style="font-size:10pt;color:#C9CCE2;margin-top:6px">TTC · soit ${esc(formatEuro(ht))} HT · valable jusqu’au ${esc(formatInvoiceDateFr(validUntil))}</div>
      </div>
      <div style="text-align:right;max-width:70mm">
        <div style="font-size:7.5pt;font-weight:700;color:#9EA3C4">Proposé à</div>
        ${clientName ? `<div style="font-size:12pt;font-weight:800;margin-top:3px">${esc(clientName)}</div>` : ""}
        ${clientLines.map((x) => `<div style="font-size:8.3pt;color:#C9CCE2;line-height:1.45">${esc(x)}</div>`).join("")}
      </div>
    </div>
  </div>`;

  const facts = [
    kv("Durée", duration),
    kv("Modalité", modality),
    kv("Participants", participantLabel),
    kv("Lieu", location),
    kv("Dates", dates),
  ]
    .filter(Boolean)
    .join("");

  const form = `
  <div class="sec" style="border-top:0;padding-top:5mm">
    <div class="lab" style="color:${VIOLET}">Formation proposée</div>
    <div style="font-size:17pt;font-weight:800;letter-spacing:-.6px;margin:3px 0 2mm;line-height:1.15">${esc(title)}</div>
    ${resume ? `<div style="font-size:9.5pt;color:${MUTED};line-height:1.5;margin-bottom:3.5mm">${esc(resume)}</div>` : ""}
    ${facts ? `<div style="display:grid;grid-template-columns:repeat(5,auto);justify-content:space-between;gap:3mm 5mm">${facts}</div>` : ""}
  </div>`;

  const incl = `
  <div class="sec">
    <div class="h" style="margin-bottom:1.5mm">Ce qui est inclus</div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1mm 5mm">
      ${inclus
        .map(
          ([i, t, s]) =>
            `<div class="row avoid" style="align-items:flex-start;padding:3px 0"><span style="width:24px;height:24px;border-radius:50%;background:${SOFT};color:${VIOLET};font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0">${esc(i)}</span><span><span style="font-size:9.5pt;font-weight:700">${esc(t)}</span><span style="display:block;font-size:8.3pt;color:${MUTED}">${esc(s)}</span></span></div>`,
        )
        .join("")}
    </div>
  </div>`;

  const lineBits = [modality, duration, "animation, supports et évaluation"].filter(Boolean);
  const tvaLab = vatRatePct ? `TVA ${vatRatePct} %` : "TVA";
  const tvaVal = tva > 0 ? formatEuro(tva) : "Exonérée";
  const tl = (a: string, b: string) =>
    `<div class="row" style="justify-content:space-between;padding:4px 0;font-size:9.5pt;color:${MUTED}"><span>${esc(a)}</span><span>${esc(b)}</span></div>`;

  const fin = financement
    ? `<div class="row avoid" style="gap:10px;padding:9px 12px;border-radius:12px;background:#E9F8EF;color:#0C6B3A;font-size:8.6pt;font-weight:700;max-width:88mm"><span>✓</span><span>${esc(financement)}</span></div>`
    : "<span></span>";

  const detailBlock = `
  <div class="sec">
    <div class="h" style="margin-bottom:1mm">Détail du prix</div>
    <div class="row avoid" style="padding:2.5mm 0;align-items:flex-start;border-bottom:1px solid ${SOFT}">
      <div style="flex:1">
        <div style="font-size:10pt;font-weight:700">Formation « ${esc(title)} »</div>
        ${lineBits.length ? `<div style="font-size:8.3pt;color:${MUTED};margin-top:2px">${esc(lineBits.join(" · "))}</div>` : ""}
      </div>
      <div style="width:34mm;text-align:right;font-size:8.8pt;color:${MUTED}">1 forfait × ${esc(formatEuro(ht))}</div>
      <div style="width:28mm;text-align:right;font-size:10pt;font-weight:800">${esc(formatEuro(ht))}</div>
    </div>
    <div class="row avoid" style="justify-content:space-between;align-items:flex-end;margin-top:0">
      ${fin}
      <div style="width:78mm">
        ${tl("Total HT", formatEuro(ht))}
        ${tl(tvaLab, tvaVal)}
        <div class="row" style="justify-content:space-between;margin-top:3mm;padding-top:3mm;border-top:1.5px solid ${INK}">
          <span style="font-size:10.5pt;font-weight:800;color:${INK}">Total TTC</span>
          <span style="font-size:17pt;font-weight:800;letter-spacing:-.6px;color:${INK}">${esc(formatEuro(ttc))}</span>
        </div>
      </div>
    </div>
  </div>`;

  const steps: Array<[string, string]> = signed
    ? [
        ["Devis signé", opts?.acceptance?.signerName ? `Par ${opts.acceptance.signerName}` : "Accepté en ligne"],
        ["Convention de formation", "Adressée après signature"],
        ["Dates et convocations", dates || "Confirmées après signature"],
      ]
    : [
        ["Vous signez ce devis", "En ligne ou par retour de ce document"],
        ["Convention de formation", "Envoyée après signature"],
        ["Dates et convocations", dates || "Confirmées après signature"],
      ];

  const sign = signed && opts?.acceptance
    ? `
  <div class="avoid" style="border-radius:18px;background:#E9F8EF;padding:4mm 6mm">
    <div style="font-size:8pt;font-weight:800;color:#0C6B3A;letter-spacing:.08em">SIGNÉ</div>
    <div style="font-size:11.5pt;font-weight:800;margin-top:4px">Devis accepté le ${esc(formatInvoiceDateFr(new Date(opts.acceptance.signedAt)))}</div>
    <div style="font-size:8.5pt;color:${MUTED};margin-top:2px">Par ${esc(opts.acceptance.signerName)}${opts.acceptance.signerRole ? ` · ${esc(opts.acceptance.signerRole)}` : ""}</div>
  </div>`
    : `
  <div class="avoid" style="border-radius:18px;background:${SOFT};padding:4mm 6mm;display:grid;grid-template-columns:1fr 1fr;gap:6mm">
    <div>
      <div class="h" style="font-size:11.5pt">Bon pour accord</div>
      <div style="font-size:8.5pt;color:${MUTED};margin:2px 0 2mm">Signez en ligne depuis votre espace Byound, ou ici : nom, fonction, date, signature et cachet.</div>
      <div style="display:flex;flex-direction:column;gap:1.5mm">
        ${steps
          .map(
            ([t, s], i) =>
              `<div class="row" style="gap:8px;align-items:flex-start"><span style="width:20px;height:20px;border-radius:50%;background:${i === 0 ? VIOLET : "#FFF"};color:${i === 0 ? "#FFF" : INK};border:1px solid ${i === 0 ? VIOLET : HAIR};font-size:8pt;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0">${i + 1}</span><span style="font-size:8.6pt;line-height:1.35"><b>${esc(t)}</b><br><span style="color:${MUTED}">${esc(s)}</span></span></div>`,
          )
          .join("")}
      </div>
    </div>
    <div style="border-radius:12px;background:#FFF;border:1px dashed #CFD1DB;min-height:22mm;padding:3mm 4mm;display:flex;flex-direction:column;justify-content:space-between"><span style="font-size:7.5pt;color:${LIGHT}">Signature et cachet</span><span style="font-size:7.5pt;color:${LIGHT}">Fait à ………………… le …… / …… / ……</span></div>
  </div>`;

  const foot = `
  <div class="avoid" style="margin-top:4mm;display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:5mm;font-size:6.9pt;color:${MUTED};line-height:1.5">
    <div>
      <div style="font-weight:800;color:${INK};font-size:7.6pt;margin-bottom:1px">${esc(company.legal_name)}</div>
      ${company.legal_form ? `${esc(company.legal_form)}<br>` : ""}
      ${esc(companyPostalAddress(company))}<br>
      ${siret ? `SIRET ${esc(siret)}` : ""}
    </div>
    <div>
      <div style="font-weight:800;color:${INK};font-size:7.6pt;margin-bottom:1px">Formation professionnelle</div>
      ${company.vat_intra ? `TVA intracom. ${esc(company.vat_intra)}<br>` : ""}
      ${esc(ndaActivityDeclaration(company.nda))}
    </div>
    <div>
      <div style="font-weight:800;color:${INK};font-size:7.6pt;margin-bottom:1px">Conditions</div>
      Devis valable jusqu’au ${esc(formatInvoiceDateFr(validUntil))}. Après signature, une convention de formation vous est adressée. Prix fermes, hors frais non mentionnés. Facturation à l’issue de la formation, paiement à 30 jours.
      ${mention ? ` ${esc(mention)}` : ""}
      CGV disponibles dans votre espace Byound.
    </div>
  </div>`;

  const html = wrapPrintHtml(CSS, `<div class="page">${hero}${form}${incl}${detailBlock}${sign}${foot}</div>`);

  return {
    quoteNumber: detail.quoteNumber,
    validUntilIso: validUntil.toISOString(),
    issuedAtIso: issuedAt.toISOString(),
    company,
    html,
  };
}

export async function renderNeoBanqueDevisPdf(
  service: SupabaseClient,
  ctx: DossierDocContext,
  opts?: {
    acceptance?: DevisHtmlAcceptance | null;
    accessToken?: string | null;
    acceptToken?: string | null;
    validityDays?: number;
  },
): Promise<{ buffer: Buffer; meta: DevisHtmlMeta; contentHash: string } | null> {
  const { data: ofRow } = await service.from("of_settings").select("*").limit(1).maybeSingle();
  const company = mergeOfSettingsIntoCompany(ofRow as Record<string, unknown> | null);

  const meta = buildDevisHtmlDocument(ctx, {
    company,
    acceptance: opts?.acceptance,
    validityDays: opts?.validityDays,
  });

  try {
    const buffer = await renderHtmlToPdf(meta.html, {
      font: "manrope",
      fullBleed: true,
    });
    const contentHash = createHash("sha256").update(buffer).digest("hex");
    return { buffer, meta, contentHash };
  } catch (err) {
    console.warn(
      "[devis-html] render failed:",
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}
