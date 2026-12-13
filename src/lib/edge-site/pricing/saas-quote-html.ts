import { amountsFromHt } from "@/lib/billing/amounts";
import { formatInvoiceDateFr } from "@/lib/billing/invoice-html";
import { byoundLogoImgHtml } from "@/lib/brand/logo-data-url";
import { BYOUND_COMPANY, companyPostalAddress } from "@/lib/company";
import { formatSiretDisplay } from "@/lib/control/address-format";
import {
  LIST_LEARNING_UNIT_CENTS,
  recruitmentPlan,
  rhBandFor,
} from "@/lib/edge-site/pricing/catalog";
import { formatPercentFr } from "@/lib/edge-site/pricing/format";
import type { SaasQuoteSnapshot } from "@/lib/edge-site/pricing/quote-request";
import { renderHtmlToPdf } from "@/lib/formation-documents/html-pdf";
import { formatEuro } from "@/lib/money/format-euro";
import type { Commitment } from "@/lib/edge-site/pricing/types";

/** Capital social déjà utilisé sur les devis OF — ne pas inventer d’autre montant. */
const SHARE_CAPITAL = "5 000 €";

export const SAAS_QUOTE_NUMBER_MARKER = "SAAS_QUOTE_NUMBER:";
export const SAAS_QUOTE_NUMBER_RE = /DEV-SAAS-(\d{4})-(\d{4})/;

export type SaasQuoteClient = {
  companyName: string;
  contactName: string;
  email?: string | null;
  addressLines?: string[];
  siren?: string | null;
  siret?: string | null;
};

export type SaasQuoteModuleRow = {
  tag: string;
  nom: string;
  accroche: string;
  volume: string;
  inclus: string[];
  detail: string;
  qte: number;
  unite: string;
  puCents: number | null;
  remise: number;
  monthlyCents: number | null;
};

export type SaasQuoteDocInput = {
  quoteNumber: string;
  issuedAt: Date;
  snapshot: SaasQuoteSnapshot;
  client: SaasQuoteClient;
};

function esc(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function formatSiren(raw: string | null | undefined): string | null {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 14) return d.slice(0, 9).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
  if (d.length !== 9) return null;
  return d.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
}

export function parseIssuedSaasQuoteNumber(notes: string | null | undefined): string | null {
  const text = String(notes ?? "");
  const marked = text.match(new RegExp(`${SAAS_QUOTE_NUMBER_MARKER}(DEV-SAAS-\\d{4}-\\d{4})`));
  if (marked?.[1]) return marked[1];
  const loose = text.match(/DEV-SAAS-\d{4}-\d{4}/);
  return loose?.[0] ?? null;
}

export function nextSaasQuoteNumber(existing: string[], year: number): string {
  const re = new RegExp(`^DEV-SAAS-${year}-(\\d{4})$`);
  let max = 0;
  for (const value of existing) {
    const match = value.match(re);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `DEV-SAAS-${year}-${String(max + 1).padStart(4, "0")}`;
}

export function appendSaasQuoteNumber(notes: string, quoteNumber: string): string {
  if (parseIssuedSaasQuoteNumber(notes) === quoteNumber) return notes;
  const trimmed = notes.replace(/\n?SAAS_QUOTE_NUMBER:DEV-SAAS-\d{4}-\d{4}/g, "").trimEnd();
  return `${trimmed}\n${SAAS_QUOTE_NUMBER_MARKER}${quoteNumber}`;
}

export function engagementLabel(commitment: Commitment): string {
  if (commitment === "prepaid") return "engagement 12 mois · paiement annuel";
  if (commitment === "flexible") return "sans engagement";
  return "engagement 12 mois";
}

export function paiementLabel(commitment: Commitment): string {
  if (commitment === "prepaid") return "paiement annuel sur facture";
  if (commitment === "flexible") return "paiement mensuel, sans engagement";
  return "paiement mensuel par prélèvement";
}

export function buildSaasQuoteModules(snapshot: SaasQuoteSnapshot): SaasQuoteModuleRow[] {
  const rows: SaasQuoteModuleRow[] = [];
  const { input, quote } = snapshot;

  for (const line of quote.lines) {
    if (line.module === "rh") {
      const band = rhBandFor(input.employees);
      const list = band.monthlyCents;
      rows.push({
        tag: "RH",
        nom: "Byound RH",
        accroche: "Pilotez les compétences.",
        volume: band.label,
        inclus: [
          "Cartographie des compétences",
          "Évaluations collaborateurs",
          "Analytics RH",
          "Open Badges et Skills Wallet",
        ],
        detail: `Forfait par tranche · ${band.label}`,
        qte: 1,
        unite: "forfait",
        puCents: list,
        remise: remiseFrom(list, 1, line.monthlyCents),
        monthlyCents: line.monthlyCents,
      });
    }

    if (line.module === "learning") {
      const billed = quote.learning?.billedLicences ?? input.learning.learners;
      const listUnit = LIST_LEARNING_UNIT_CENTS;
      const volume = quote.learning?.volumeDiscountPct ?? 0;
      const listTotal = line.monthlyCents == null ? null : listUnit * billed;
      rows.push({
        tag: "LEARNING",
        nom: "Byound Learning",
        accroche: "Transformez l’apprentissage.",
        volume: `${billed} licence${billed > 1 ? "s" : ""}`,
        inclus: [
          "LMS : création, import, parcours, quiz",
          "Byound AI (enveloppe mutualisée)",
          "Gamification",
          "Learning Analytics",
        ],
        detail:
          volume > 0
            ? `Licences apprenants · remise volume ${formatPercentFr(volume)}`
            : "Licences apprenants",
        qte: billed,
        unite: "lic.",
        puCents: line.monthlyCents == null ? null : listUnit,
        remise: remiseFrom(listTotal, 1, line.monthlyCents),
        monthlyCents: line.monthlyCents,
      });
    }

    if (line.module === "recruitment") {
      const plan = recruitmentPlan(input.recruitment.plan);
      rows.push({
        tag: "RECRUITMENT",
        nom: `Byound Recruitment · ${plan.label}`,
        accroche: "Recrutez au-delà du CV.",
        volume: `Formule ${plan.label}`,
        inclus: [
          "ATS intégré",
          `${plan.simultaneousOffers} offres simultanées`,
          `${plan.evaluationsPerMonth} évaluations candidats / mois`,
          "Matching et vivier de talents",
        ],
        detail: `Formule ${plan.label} · ${plan.simultaneousOffers} offres · ${plan.evaluationsPerMonth} évaluations / mois`,
        qte: 1,
        unite: "forfait",
        puCents: plan.monthlyCents,
        remise: remiseFrom(plan.monthlyCents, 1, line.monthlyCents),
        monthlyCents: line.monthlyCents,
      });
    }
  }

  return rows;
}

function remiseFrom(listCents: number | null, qty: number, monthlyCents: number | null): number {
  if (listCents == null || monthlyCents == null || listCents <= 0 || qty <= 0) return 0;
  const listTotal = listCents * qty;
  if (listTotal <= 0) return 0;
  const ratio = 1 - monthlyCents / listTotal;
  return ratio > 0.0005 ? ratio : 0;
}

function money(cents: number | null): string {
  if (cents == null) return "Sur devis";
  return formatEuro(cents);
}

export function buildSaasQuoteHtml(input: SaasQuoteDocInput): string {
  const company = BYOUND_COMPANY;
  const modules = buildSaasQuoteModules(input.snapshot);
  const commitment = input.snapshot.input.commitment;
  const monthly = amountsFromHt(input.snapshot.quote.monthlyCents, "standard_20");
  const durationMonths = commitment === "flexible" ? 1 : 12;
  const yearlyHt = monthly.htCents * durationMonths;
  const yearlyTtc = monthly.ttcCents * durationMonths;
  const validUntil = addDays(input.issuedAt, 30);
  const issuedLabel = formatInvoiceDateFr(input.issuedAt);
  const validLabel = formatInvoiceDateFr(validUntil);
  const siret = formatSiretDisplay(company.siret);
  const clientSiren =
    formatSiren(input.client.siren) ||
    formatSiren(input.client.siret) ||
    null;
  const clientLines = [
    ...(input.client.addressLines ?? []).map((line) => line.trim()).filter(Boolean),
    clientSiren ? `SIREN ${clientSiren}` : "",
    input.client.contactName
      ? `À l’attention de ${input.client.contactName}`
      : "",
  ].filter(Boolean);

  const cards = modules
    .map(
      (mod) => `<article class="card">
  <div class="card-kicker"><span>${esc(mod.tag)}</span> ${esc(mod.volume)}</div>
  <h3>${esc(mod.nom)}</h3>
  <p class="accroche">${esc(mod.accroche)}</p>
  <ul>${mod.inclus.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
  <p class="card-price">${esc(mod.monthlyCents == null ? "Sur devis" : `${money(mod.monthlyCents)} HT / mois`)}</p>
</article>`,
    )
    .join("");

  const tableRows = modules
    .map((mod) => {
      const remise =
        mod.remise > 0 ? `− ${esc(formatPercentFr(mod.remise * 100))}` : "—";
      return `<tr>
  <td><strong>${esc(mod.nom)}</strong><div class="sub">${esc(mod.detail)}</div></td>
  <td class="num">${esc(String(mod.qte))} ${esc(mod.unite)}</td>
  <td class="num">${esc(mod.puCents == null ? "—" : money(mod.puCents))}</td>
  <td class="num">${remise}</td>
  <td class="num">${esc(mod.monthlyCents == null ? "Sur devis" : money(mod.monthlyCents))}</td>
</tr>`;
    })
    .join("");

  const facturation =
    commitment === "prepaid"
      ? "Annuelle. Paiement à 30 jours. Pas d’escompte pour paiement anticipé."
      : "Mensuelle terme à échoir. Paiement à 30 jours. Pas d’escompte pour paiement anticipé.";
  const duree =
    commitment === "flexible"
      ? "Abonnement mensuel à compter de l’ouverture des accès."
      : `Abonnement de ${durationMonths} mois à compter de l’ouverture des accès.`;

  const body = `
<div class="sheet">
  <div class="running">1 / 2 Byound · Devis ${esc(input.quoteNumber)}</div>
  <header class="top">
    <div class="brand">
      ${byoundLogoImgHtml({ variant: "noir", heightPx: 28 })}
      <div class="wordmark">BYOUND</div>
    </div>
    <div class="meta">Devis ${esc(input.quoteNumber)} · ${esc(issuedLabel)}</div>
  </header>
  <p class="kicker">Abonnement plateforme · ${esc(engagementLabel(commitment))}</p>
  <p class="hero">${esc(money(monthly.htCents))}</p>
  <p class="hero-sub">HT / mois · soit ${esc(money(yearlyHt))} HT / an</p>
  <div class="split">
    <div>
      <div class="lab">Proposé à</div>
      <p class="client-name">${esc(input.client.companyName)}</p>
      ${clientLines.map((line) => `<p class="client-line">${esc(line)}</p>`).join("")}
    </div>
    <div class="valid">
      <div class="lab">Valable jusqu’au</div>
      <p class="valid-date">${esc(validLabel)}</p>
    </div>
  </div>
  <h2>Votre configuration</h2>
  <p class="config-sub">${esc(String(modules.length))} module${modules.length > 1 ? "s" : ""} pour ${esc(String(input.snapshot.input.employees))} collaborateurs</p>
  <div class="cards">${cards}</div>
  <h2>Détail du prix</h2>
  <table>
    <thead>
      <tr>
        <th>Module</th>
        <th class="num">Quantité</th>
        <th class="num">Prix unitaire</th>
        <th class="num">Remise</th>
        <th class="num">Mensuel HT</th>
      </tr>
    </thead>
    <tbody>${tableRows}</tbody>
  </table>
  <div class="totals">
    <div class="duration">
      <div class="lab">Sur la durée d’engagement</div>
      <p class="dur-ht">${esc(money(yearlyHt))} HT · ${esc(String(durationMonths))} mois</p>
      <p class="dur-ttc">${esc(money(yearlyTtc))} TTC · ${esc(paiementLabel(commitment))}</p>
    </div>
    <table class="sum">
      <tr><td>Total mensuel HT</td><td>${esc(money(monthly.htCents))}</td></tr>
      <tr><td>TVA 20 %</td><td>${esc(money(monthly.tvaCents))}</td></tr>
      <tr class="strong"><td>Total mensuel TTC</td><td>${esc(money(monthly.ttcCents))}</td></tr>
    </table>
  </div>
</div>
<div class="sheet">
  <div class="running">2 / 2 Byound · Devis ${esc(input.quoteNumber)}</div>
  <h2>Inclus dans votre abonnement</h2>
  <div class="inclus">
    <div><div class="ico">↻</div><strong>Mises à jour continues</strong><p>Nouvelles fonctionnalités incluses</p></div>
    <div><div class="ico">☎</div><strong>Support</strong><p>${esc(company.email)}</p></div>
    <div><div class="ico">⚑</div><strong>Mise en route</strong><p>Import des collaborateurs et paramétrage</p></div>
    <div><div class="ico">🔒</div><strong>Données protégées</strong><p>Conforme RGPD</p></div>
    <div><div class="ico">⇄</div><strong>Accès illimités</strong><p>Managers et RH sans surcoût</p></div>
    <div><div class="ico">⇩</div><strong>Vos données</strong><p>Export à tout moment</p></div>
  </div>
  <h2>Bon pour accord</h2>
  <p class="lead">Signez en ligne depuis le lien reçu par email, ou retournez ce devis signé — nom, fonction, date, signature et cachet.</p>
  <ol class="steps">
    <li><strong>Vous signez ce devis</strong><span>En ligne ou par retour de ce document</span></li>
    <li><strong>Création de votre espace</strong><span>Après signature</span></li>
    <li><strong>Mise en route</strong><span>Import des collaborateurs et paramétrage</span></li>
  </ol>
  <div class="sign">
    <div class="lab">Signature et cachet</div>
    <p>Fait à ………………… le …… / …… / ……</p>
  </div>
  <h2>Conditions</h2>
  <dl class="conds">
    <div><dt>Durée</dt><dd>${esc(duree)}</dd></div>
    <div><dt>Facturation</dt><dd>${esc(facturation)}</dd></div>
    <div><dt>Retard</dt><dd>Pénalités au taux de trois fois le taux d’intérêt légal et indemnité forfaitaire de 40 € (art. L441-10 C. com.).</dd></div>
    <div><dt>Ajustements</dt><dd>Ajout de licences possible en cours de contrat, au prorata.</dd></div>
    <div><dt>Cadre</dt><dd>CGV et accord de traitement des données (RGPD) annexés. Les formations Byound font l’objet de devis distincts.</dd></div>
  </dl>
  <footer>
    <strong>Byound</strong>
    <p>${esc(company.legal_form)} au capital de ${SHARE_CAPITAL}</p>
    <p>${esc(companyPostalAddress(company))}</p>
    <p>SIRET ${esc(siret)} · TVA intracommunautaire ${esc(company.vat_intra)}</p>
    <p>${esc(company.email)}</p>
  </footer>
</div>`;

  const css = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; }
.sheet {
  width: 210mm; min-height: 297mm; padding: 11mm 13mm 16mm;
  page-break-after: always; position: relative;
  color: #0B1220; font-family: Manrope, Inter, "Helvetica Neue", Arial, sans-serif;
  font-size: 9.2pt; letter-spacing: -0.02px; -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.sheet:last-child { page-break-after: auto; }
.running { font-size: 7.5pt; color: #7A8499; margin-bottom: 7mm; }
.top { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
.brand { display: flex; align-items: center; gap: 10px; }
.wordmark { font-size: 13pt; font-weight: 800; letter-spacing: 0.28em; }
.meta { font-size: 8.5pt; color: #5B6578; font-weight: 700; }
.kicker { margin: 8mm 0 1mm; font-size: 9pt; color: #5B6578; }
.hero { margin: 0; font-size: 28pt; font-weight: 800; letter-spacing: -1.2px; color: #16307E; line-height: 1; }
.hero-sub { margin: 2mm 0 7mm; color: #5B6578; }
.split { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 8mm; }
.lab { font-size: 7.4pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #7A8499; }
.client-name { margin: 2px 0 2px; font-size: 12pt; font-weight: 800; }
.client-line { margin: 0; color: #3C465C; }
.valid { text-align: right; }
.valid-date { margin: 2px 0 0; font-size: 12pt; font-weight: 800; }
h2 { font-size: 11pt; font-weight: 800; margin: 0 0 2mm; letter-spacing: -0.2px; }
.config-sub { margin: 0 0 4mm; color: #5B6578; }
.cards { display: grid; grid-template-columns: repeat(${Math.min(3, Math.max(1, modules.length))}, 1fr); gap: 3.2mm; margin-bottom: 7mm; }
.card { border: 1px solid #E4E8F2; border-radius: 10px; padding: 3.5mm 3.4mm 3mm; min-height: 48mm; }
.card-kicker { font-size: 7.2pt; font-weight: 800; letter-spacing: .08em; color: #16307E; margin-bottom: 2mm; }
.card-kicker span { background: #EEF2FF; border-radius: 999px; padding: 1px 7px; margin-right: 4px; }
.card h3 { margin: 0 0 1mm; font-size: 10.5pt; }
.accroche { margin: 0 0 2.5mm; color: #5B6578; }
.card ul { margin: 0; padding: 0; list-style: none; }
.card li { position: relative; padding-left: 12px; margin: 0 0 1.2mm; color: #243049; }
.card li:before { content: "✓"; position: absolute; left: 0; color: #16307E; font-weight: 800; }
.card-price { margin: 3mm 0 0; font-weight: 800; color: #16307E; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: 7.4pt; letter-spacing: .08em; text-transform: uppercase; color: #7A8499; border-bottom: 1px solid #E4E8F2; padding: 0 2mm 2mm 0; }
td { padding: 2.6mm 2mm 2.6mm 0; border-bottom: 1px solid #EEF1F7; vertical-align: top; }
.sub { font-weight: 400; color: #5B6578; margin-top: 1px; font-size: 8pt; }
.num { text-align: right; white-space: nowrap; }
.totals { display: flex; justify-content: space-between; gap: 10mm; margin-top: 6mm; align-items: flex-start; }
.duration { max-width: 88mm; }
.dur-ht { margin: 1mm 0 0; font-size: 12pt; font-weight: 800; }
.dur-ttc { margin: 1mm 0 0; color: #5B6578; }
.sum { width: 78mm; }
.sum td { border: 0; padding: 1.4mm 0; }
.sum td:last-child { text-align: right; font-weight: 700; }
.sum .strong td { font-size: 11pt; font-weight: 800; border-top: 1px solid #E4E8F2; padding-top: 2.4mm; }
.inclus { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4mm; margin: 3mm 0 8mm; }
.inclus > div { border: 1px solid #E4E8F2; border-radius: 10px; padding: 3.4mm; }
.ico { font-size: 12pt; margin-bottom: 1.5mm; }
.inclus p { margin: 1mm 0 0; color: #5B6578; }
.lead { color: #3C465C; margin-top: 0; }
.steps { margin: 0 0 6mm; padding: 0; list-style: none; counter-reset: step; }
.steps li { counter-increment: step; display: grid; grid-template-columns: 8mm 1fr; column-gap: 3mm; margin: 0 0 3mm; }
.steps li:before { content: counter(step); width: 7mm; height: 7mm; border-radius: 999px; background: #16307E; color: #fff; font-weight: 800; font-size: 8pt; display: flex; align-items: center; justify-content: center; }
.steps span { display: block; color: #5B6578; }
.sign { border: 1px dashed #C9D0DE; border-radius: 10px; min-height: 28mm; padding: 4mm; margin-bottom: 8mm; }
.conds { margin: 0; }
.conds > div { display: grid; grid-template-columns: 28mm 1fr; gap: 3mm; margin: 0 0 2.4mm; }
dt { font-weight: 800; }
dd { margin: 0; color: #3C465C; }
footer { margin-top: 8mm; padding-top: 4mm; border-top: 1px solid #E4E8F2; color: #5B6578; font-size: 8pt; }
footer p { margin: 0.6mm 0 0; }
`;

  return `<style>${css}</style>${body}`;
}

export async function renderSaasQuotePdf(input: SaasQuoteDocInput): Promise<Buffer> {
  return renderHtmlToPdf(buildSaasQuoteHtml(input), { font: "manrope", fullBleed: true });
}
