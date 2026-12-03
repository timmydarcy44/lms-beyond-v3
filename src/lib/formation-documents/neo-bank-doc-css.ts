/** Gabarit néo-banque partagé devis / facture (HTML → PDF A4). */
export const NEO_BANK_DOC_CSS = `
  * { box-sizing: border-box; }
  body { background: #fff; color: #0A0B12; font-size: 10.5px; line-height: 1.35; }
  .page { padding: 18mm 16mm 14mm; width: 210mm; min-height: 297mm; }
  .row { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
  .brand { display: flex; align-items: center; gap: 8px; }
  .logo { width: 28px; height: 28px; border-radius: 8px; background: #6E5BFF; color: #fff; font-weight: 800; display: flex; align-items: center; justify-content: center; font-size: 14px; }
  .brand-name { font-weight: 800; font-size: 16px; }
  .right { text-align: right; }
  .h-devis { font-size: 30px; font-weight: 800; margin: 0; letter-spacing: -0.02em; }
  .meta { color: #5B6178; margin-top: 4px; }
  .badge { display: inline-block; margin-top: 8px; background: #6E5BFF; color: #fff; border-radius: 999px; padding: 4px 10px; font-size: 10px; font-weight: 700; }
  .hero { margin-top: 16px; border-radius: 20px; padding: 18px 20px; color: #fff;
    background: linear-gradient(135deg, #1A1440 0%, #3A2BA0 45%, #6E5BFF 100%); }
  .hero-label { opacity: 0.85; font-size: 11px; font-weight: 600; }
  .hero-amount { font-size: 46px; font-weight: 800; letter-spacing: -0.03em; margin: 4px 0 6px; }
  .hero-title { font-size: 13px; font-weight: 600; opacity: 0.95; }
  .mini { display: flex; gap: 10px; margin-top: 14px; }
  .mini > div { flex: 1; background: rgba(255,255,255,0.14); border-radius: 12px; padding: 10px 12px; }
  .mini .lbl { font-size: 10px; opacity: 0.8; }
  .mini .val { font-size: 16px; font-weight: 800; margin-top: 2px; }
  .cards { display: flex; gap: 12px; margin-top: 14px; }
  .card { flex: 1; background: #F4F5F8; border-radius: 14px; padding: 12px 14px; }
  .card h3 { margin: 0 0 8px; font-size: 11px; color: #6E5BFF; font-weight: 800; text-transform: none; }
  .card p { margin: 0 0 3px; }
  .section { margin-top: 16px; }
  .section-title { font-size: 13px; font-weight: 800; margin: 0 0 8px; }
  .pills { display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0 10px; }
  .pill { background: #EEEAFF; color: #3A2BA0; border-radius: 999px; padding: 3px 9px; font-size: 10px; font-weight: 700; }
  .facts { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px; margin-bottom: 12px; }
  .fact { background: #F4F5F8; border-radius: 12px; padding: 10px; }
  .fact .lbl { color: #5B6178; font-size: 9px; font-weight: 700; }
  .fact .val { font-weight: 700; margin-top: 3px; font-size: 11px; }
  .fact .val.empty { color: #9AA0B5; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 9px; color: #5B6178; padding: 6px 4px; border-bottom: 1px solid #E4E6EF; }
  td { padding: 8px 4px; border-bottom: 1px solid #EEF0F6; vertical-align: top; }
  td.num, th.num { text-align: right; white-space: nowrap; }
  .totals { margin-top: 10px; display: flex; justify-content: flex-end; }
  .totals-box { width: 220px; }
  .totals-box .line { display: flex; justify-content: space-between; padding: 3px 0; }
  .ttc { margin-top: 8px; background: #0A0B12; color: #fff; border-radius: 12px; padding: 10px 12px; display: flex; justify-content: space-between; font-weight: 800; }
  .two { display: flex; gap: 12px; margin-top: 14px; }
  .box { flex: 1; border: 1px solid #E4E6EF; border-radius: 14px; padding: 12px; }
  .box h4 { margin: 0 0 6px; font-size: 11px; font-weight: 800; }
  .muted { color: #5B6178; }
  .small { font-size: 9.5px; }
  .bottom { display: flex; gap: 12px; margin-top: 14px; align-items: stretch; }
  .bpa { flex: 1.2; border: 1.5px dashed #C5C9DA; border-radius: 14px; padding: 12px; }
  .bpa-title { font-weight: 800; margin-bottom: 8px; }
  .bpa-grid { display: grid; gap: 10px; color: #5B6178; }
  .online { flex: 0.8; background: #0A0B12; color: #fff; border-radius: 14px; padding: 12px; text-align: center; }
  .online-title { font-weight: 800; margin-bottom: 8px; }
  .qr { width: 96px; height: 96px; background: #fff; border-radius: 8px; padding: 4px; }
  .accepted-banner { flex: 1; background: #F3F0FF; border: 1.5px solid #7B61FF; border-radius: 14px; padding: 14px; color: #0A0B12; }
  .accepted-badge { display: inline-block; background: #7B61FF; color: #fff; font-size: 9px; font-weight: 800; letter-spacing: 0.08em; padding: 3px 8px; border-radius: 999px; margin-bottom: 8px; }
  .accepted-meta { margin-top: 6px; color: #5B6178; font-size: 10px; }
  .accepted-track { margin-top: 8px; font-weight: 800; font-size: 11px; letter-spacing: 0.04em; color: #4C3FE0; }
  .footer { margin-top: 16px; padding-top: 8px; border-top: 1px solid #E4E6EF; display: flex; justify-content: space-between; color: #8A90A5; font-size: 8.5px; }
  .qqoc { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
  .qqoc h4 { margin: 0 0 6px; font-size: 11px; font-weight: 800; color: #3A2BA0; }
  .qqoc ul { margin: 0; padding-left: 16px; }
  .qqoc li { margin: 0 0 3px; }
  .program { margin-top: 12px; }
  .program h4 { margin: 0 0 8px; font-size: 11px; font-weight: 800; color: #3A2BA0; }
  .program-sec { margin: 0 0 8px; }
  .program-sec strong { display: block; font-size: 11px; }
  .program-sec .muted { margin-top: 2px; }
`;
