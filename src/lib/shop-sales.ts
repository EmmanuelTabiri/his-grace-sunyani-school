import type { Cell } from "./reports";

export type SaleItem = { name: string; quantity: number; unit_price: number };
export type SaleItemDraft = { name: string; quantity: string; unit_price: string };
export const SALE_METHODS = ["Cash", "Mobile Money", "Bank transfer"] as const;

const cents = (n: number) => Math.round(n * 100) / 100;

/** Total owed for a sale: quantity × unit price for every item, in Ghana Cedi. */
export function saleTotal(items: SaleItem[]) {
  return cents(items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0));
}

/** Turns the form rows into sale items. Blank rows are skipped; returns null when a row is incomplete or nothing is left. */
export function cleanSaleItems(rows: SaleItemDraft[]): SaleItem[] | null {
  const items: SaleItem[] = [];
  for (const row of rows) {
    const name = row.name.trim();
    if (!name && !row.unit_price.trim()) continue;
    const quantity = Number(row.quantity);
    const unit_price = Number(row.unit_price);
    if (!name || !Number.isInteger(quantity) || quantity <= 0 || !(unit_price > 0) || cents(unit_price) !== unit_price) return null;
    items.push({ name, quantity, unit_price });
  }
  return items.length ? items : null;
}

/** Reads the saved item list of a sale. */
export function readSaleItems(value: unknown): SaleItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    const item = raw as Partial<SaleItem> | null;
    return item && typeof item.name === "string" && typeof item.quantity === "number" && typeof item.unit_price === "number"
      ? [{ name: item.name, quantity: item.quantity, unit_price: item.unit_price }]
      : [];
  });
}

export const SALE_RECEIPT_HEAD = ["Receipt", "Buyer", "Date", "Item", "Qty", "Unit price (GHS)", "Amount (GHS)"];

/** One receipt line per item sold, then the total paid and how. */
export function saleReceiptRows(sale: { receipt_no: string; buyer_name: string; sale_date: string; method: string; total: number; items: unknown }): Cell[][] {
  const lines: Cell[][] = readSaleItems(sale.items).map((item) => [sale.receipt_no, sale.buyer_name, sale.sale_date, item.name, item.quantity, item.unit_price.toFixed(2), cents(item.quantity * item.unit_price).toFixed(2)]);
  return [...lines, [sale.receipt_no, sale.buyer_name, sale.sale_date, `TOTAL PAID · ${sale.method}`, "", "", Number(sale.total).toFixed(2)]];
}
