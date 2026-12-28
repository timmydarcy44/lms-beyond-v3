import { describe, expect, it } from "vitest";
import {
  agendaDayChip,
  caDeltaPercent,
  caTotals,
  greetingWord,
  groupAppointmentLabel,
  invoiceHtCents,
  periodRange,
  rollingMonthBars,
} from "@/lib/praticien/dashboard-home";
import { jessicaInvoiceIssuedAt, mapJessicaInvoiceToDashboard } from "@/lib/praticien/jessica-cabinet-invoices";

describe("praticien dashboard CA", () => {
  it("greets Bonsoir from 18:00 Paris", () => {
    expect(greetingWord(new Date("2026-06-15T07:00:00.000Z"))).toBe("Bonjour");
    expect(greetingWord(new Date("2026-06-15T16:30:00.000Z"))).toBe("Bonsoir");
  });

  it("converts TTC to HT when VAT applies", () => {
    expect(invoiceHtCents(12000, true)).toBe(10000);
    expect(invoiceHtCents(9000, false)).toBe(9000);
  });

  it("sums billed HT for the current month only", () => {
    const now = new Date("2026-03-15T12:00:00.000Z");
    const { start, end } = periodRange("month", now);
    const invoices = [
      { id: "1", amountCents: 10000, status: "sent", sentAt: "2026-03-02T10:00:00.000Z", createdAt: "2026-03-02T10:00:00.000Z" },
      { id: "2", amountCents: 5000, status: "draft", sentAt: null, createdAt: "2026-03-10T10:00:00.000Z" },
      { id: "3", amountCents: 8000, status: "sent", sentAt: "2026-02-02T10:00:00.000Z", createdAt: "2026-02-02T10:00:00.000Z" },
    ];
    const totals = caTotals(invoices, false, start, end);
    expect(totals.billedHt).toBe(15000);
    expect(totals.collectedHt).toBe(10000);
    expect(totals.pendingHt).toBe(5000);
  });

  it("counts a paid session invoice in collected CA", () => {
    const now = new Date("2026-03-15T12:00:00.000Z");
    const { start, end } = periodRange("month", now);
    const totals = caTotals(
      [{ id: "paid-1", amountCents: 9500, status: "paid", sentAt: "2026-03-08T10:00:00.000Z", createdAt: "2026-03-08T10:00:00.000Z" }],
      false,
      start,
      end,
    );
    expect(totals.billedHt).toBe(9500);
    expect(totals.collectedHt).toBe(9500);
    expect(totals.pendingHt).toBe(0);
  });

  it("hides the delta without previous history", () => {
    expect(caDeltaPercent(12000, 0)).toBeNull();
    expect(caDeltaPercent(12000, 10000)).toBe(20);
    expect(caDeltaPercent(8000, 10000)).toBe(-20);
  });

  it("builds 7 rolling month bars without inventing amounts", () => {
    const now = new Date("2026-03-15T12:00:00.000Z");
    const bars = rollingMonthBars(
      [{ id: "1", amountCents: 20000, status: "sent", sentAt: "2026-03-01T10:00:00.000Z", createdAt: "2026-03-01T10:00:00.000Z" }],
      false,
      now,
    );
    expect(bars).toHaveLength(7);
    expect(bars.at(-1)?.current).toBe(true);
    expect(bars.at(-1)?.cents).toBe(20000);
    expect(bars.slice(0, 6).every((bar) => bar.cents === 0)).toBe(true);
  });

  it("shows the month on an agenda day chip", () => {
    const chip = agendaDayChip("2026-12-28T09:45:00.000Z");
    expect(chip.dow).toBe("LUN");
    expect(chip.day).toBe(28);
    expect(chip.month).toBe("DÉC");
  });

  it("names the month on a grouped appointment day", () => {
    expect(groupAppointmentLabel("2026-12-30T09:45:00.000Z", new Date("2026-12-27T12:00:00.000Z"))).toBe(
      "Mercredi 30 décembre 2026",
    );
  });

  it("places a Jessica cabinet invoice in the Paris month of invoice_date", () => {
    const mapped = mapJessicaInvoiceToDashboard({
      id: "inv-1",
      amount_cents: 9500,
      invoice_date: "2026-03-01",
      created_at: "2026-03-01T08:00:00.000Z",
    });
    const now = new Date("2026-03-15T12:00:00.000Z");
    const { start, end } = periodRange("month", now);
    expect(jessicaInvoiceIssuedAt("2026-03-01").startsWith("2026-03-01")).toBe(true);
    expect(caTotals([mapped], false, start, end).billedHt).toBe(9500);
  });
});
