import { createHash } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BYOUND_COMPANY,
  assertCompanyReadyForQuote,
  companyPostalAddress,
  formatNda,
  mergeOfSettingsIntoCompany,
  ndaActivityDeclaration,
  type CompanyIdentity,
} from "@/lib/company";
import type { DossierDocContext } from "@/lib/formation-documents/context";
import { formatPostalAddress } from "@/lib/formation-documents/postal-address";
import { formationDocumentPublicUrl } from "@/lib/formation-documents/public-url";
import { buildQuoteDetailFromContext } from "@/lib/formation-documents/fill-devis-vault";
import { renderHtmlToPdf } from "@/lib/formation-documents/html-pdf";
import {
  formatDateAdmin,
  formatDatesShort,
  formatDuration,
  slotsFromDocContext,
} from "@/lib/formation-documents/session-dates";
import { formatEuro } from "@/lib/money/format-euro";
import { NEO_BANK_DOC_CSS } from "@/lib/formation-documents/neo-bank-doc-css";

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

function modalityPills(ctx: DossierDocContext): string[] {
  const pills: string[] = [];
  if (ctx.dossier.modality_intra_inter === "intra") pills.push("Intra-entreprise");
  else if (ctx.dossier.modality_intra_inter === "inter") pills.push("Inter-entreprises");
  const m = (ctx.dossier.modality_presence || "").toLowerCase();
  if (m.includes("distan")) pills.push("Distanciel");
  else if (m.includes("mixte") || m.includes("hybride")) pills.push("Hybride");
  else pills.push("Présentiel");
  return pills;
}

function formatSiret(raw: string | null | undefined): string {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length !== 14) return d || "—";
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, "$1 $2 $3 $4");
}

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
  const vatRatePct = ht > 0 && tva > 0 ? Math.round((tva / ht) * 100) : null;

  const pills = modalityPills(ctx)
    .map((p) => `<span class="pill">${esc(p)}</span>`)
    .join("");

  const duration = orPrecise(
    ctx.course?.duration?.trim() || (slots.length ? formatDuration(slots) : ""),
  );
  const dates = orPrecise(slots.length ? formatDatesShort(slots) : "");
  const location = orPrecise(ctx.session?.location_label || "");
  const participants =
    ctx.participants.length > 0 ? String(ctx.participants.length) : "À préciser";

  const linesHtml = detail.lines
    .map(
      (line) => `<tr>
      <td>
        <strong>${esc(line.designation)}</strong>
        ${line.description ? `<div class="muted small">${esc(line.description)}</div>` : ""}
      </td>
      <td class="num">${esc(line.qty)}</td>
      <td class="num">${esc(line.unitPriceHt)}</td>
      <td class="num">${esc(line.vatRate)}</td>
      <td class="num">${esc(line.totalHt)}</td>
    </tr>`,
    )
    .join("");

  const acceptanceBox = opts?.acceptance
    ? `<div class="accepted-banner">
        <div class="accepted-badge">SIGNÉ</div>
        <strong>Devis accepté le ${esc(formatDateAdmin(new Date(opts.acceptance.signedAt)))}</strong>
        <div>Par ${esc(opts.acceptance.signerName)}${opts.acceptance.signerRole ? ` · ${esc(opts.acceptance.signerRole)}` : ""}</div>
        <div class="accepted-meta">Signature électronique${opts.acceptance.method ? ` · ${esc(opts.acceptance.method)}` : " · code e-mail OTP"}${opts.acceptance.emailedTo ? ` · ${esc(opts.acceptance.emailedTo)}` : ""}</div>
        ${opts.acceptance.trackingId ? `<div class="accepted-track">N° suivi ${esc(opts.acceptance.trackingId)}</div>` : ""}
        ${opts.acceptance.sealShort ? `<div class="accepted-meta">Sceau ${esc(opts.acceptance.sealShort)}</div>` : ""}
      </div>`
    : `<div class="bpa">
        <div class="bpa-title">Bon pour accord</div>
        <div class="bpa-grid">
          <div>Date : _______________</div>
          <div>Nom : _______________</div>
          <div>Signature / cachet</div>
        </div>
      </div>`;

  const qrBlock = opts?.publicUrl
    ? `<div class="online">
        <div class="online-title">Ou acceptez en ligne</div>
        <img class="qr" src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&amp;data=${encodeURIComponent(opts.publicUrl)}" alt="QR" />
        <div class="muted small">Scannez pour ouvrir le devis</div>
      </div>`
    : "";

  const funding =
    (ctx.dossier.funding_type || "").toLowerCase().includes("opco") ||
    Boolean(ctx.dossier.opco_name || ctx.organization.opco_name)
      ? `Prise en charge OPCO possible${
          ctx.dossier.opco_name || ctx.organization.opco_name
            ? ` (${esc(ctx.dossier.opco_name || ctx.organization.opco_name || "")})`
            : ""
        }. Byound vous accompagne dans le montage du dossier.`
      : "Prise en charge OPCO possible. Byound vous accompagne dans le montage du dossier si besoin.";

  const html = `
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
      <p class="h-devis">Devis</p>
      <div class="meta">N° ${esc(detail.quoteNumber)} · émis le ${esc(formatDateAdmin(issuedAt))}</div>
      <div class="badge">Valable jusqu'au ${esc(formatDateAdmin(validUntil))}</div>
    </div>
  </div>

  <div class="hero">
    <div class="hero-label">Montant total TTC</div>
    <div class="hero-amount">${esc(formatEuro(ttc))}</div>
    <div class="hero-title">${esc(title)}</div>
    <div class="mini">
      <div><div class="lbl">Montant HT</div><div class="val">${esc(formatEuro(ht))}</div></div>
      <div><div class="lbl">TVA${vatRatePct != null ? ` ${vatRatePct} %` : ""}</div><div class="val">${esc(formatEuro(tva))}</div></div>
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
      ${
        ctx.dossier.contact_name
          ? `<p>${esc(ctx.organization.name)}</p>`
          : ""
      }
      <p>${esc(formatPostalAddress(ctx.organization) || "—")}</p>
      <p>SIRET ${esc(formatSiret(ctx.organization.siret))}</p>
    </div>
  </div>

  <div class="section">
    <div class="section-title">${esc(title)}</div>
    <div class="pills">${pills}</div>
    <div class="facts">
      <div class="fact"><div class="lbl">Durée</div><div class="val ${duration === "À préciser" ? "empty" : ""}">${esc(duration)}</div></div>
      <div class="fact"><div class="lbl">Dates</div><div class="val ${dates === "À préciser" ? "empty" : ""}">${esc(dates)}</div></div>
      <div class="fact"><div class="lbl">Lieu</div><div class="val ${location === "À préciser" ? "empty" : ""}">${esc(location)}</div></div>
      <div class="fact"><div class="lbl">Participants</div><div class="val ${participants === "À préciser" ? "empty" : ""}">${esc(participants)}</div></div>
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
      <tbody>${linesHtml}</tbody>
    </table>

    <div class="totals">
      <div class="totals-box">
        <div class="line"><span class="muted">Total HT</span><span>${esc(detail.totals.totalHt)}</span></div>
        ${detail.totals.vatRows
          .map(
            (r) =>
              `<div class="line"><span class="muted">${esc(r.label)}</span><span>${esc(r.amount)}</span></div>`,
          )
          .join("")}
        <div class="ttc"><span>Total TTC</span><span>${esc(detail.totals.totalTtc)}</span></div>
      </div>
    </div>
  </div>

  <div class="two">
    <div class="box">
      <h4>Financement</h4>
      <p class="muted">${funding}</p>
    </div>
    <div class="box">
      <h4>Conditions</h4>
      <p class="muted">Validité ${validityDays} jours. Acceptation = commande sous réserve de convention de formation. Règlement par virement sous 30 jours à réception de facture.</p>
    </div>
  </div>

  <div class="bottom">
    ${acceptanceBox}
    ${qrBlock}
  </div>

  <div class="footer">
    <div>${esc(company.legal_name)} · SIRET ${esc(formatSiret(company.siret))} · TVA ${esc(company.vat_intra)} · ${esc(companyPostalAddress(company))}</div>
    <div>${esc(ndaActivityDeclaration(company.nda))}</div>
    <div>Page 1 / 1</div>
  </div>
</div>`;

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

  let publicUrl: string | null = null;
  if (opts?.accessToken) {
    publicUrl = formationDocumentPublicUrl(
      String(opts.accessToken),
      opts.acceptToken ? String(opts.acceptToken) : null,
    );
  }

  const meta = buildDevisHtmlDocument(ctx, {
    company,
    acceptance: opts?.acceptance,
    publicUrl,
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
