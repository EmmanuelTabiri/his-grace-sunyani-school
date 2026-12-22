import { describe, expect, it } from "vitest";
import { cleanSaleItems, saleReceiptRows, saleTotal } from "./shop-sales";

describe("school shop sales", () => {
  it("totals quantity times price for every item", () => {
    expect(saleTotal([{ name: "Uniform", quantity: 2, unit_price: 85.5 }, { name: "Exercise book", quantity: 10, unit_price: 3.2 }])).toBe(203);
  });
  it("skips blank rows and keeps complete ones", () => {
    expect(cleanSaleItems([{ name: " Uniform ", quantity: "2", unit_price: "85.50" }, { name: "", quantity: "1", unit_price: "" }])).toEqual([{ name: "Uniform", quantity: 2, unit_price: 85.5 }]);
  });
  it("refuses a sale with no items, part quantities or no price", () => {
    expect(cleanSaleItems([{ name: "", quantity: "1", unit_price: "" }])).toBeNull();
    expect(cleanSaleItems([{ name: "Book", quantity: "1.5", unit_price: "10" }])).toBeNull();
    expect(cleanSaleItems([{ name: "Book", quantity: "1", unit_price: "0" }])).toBeNull();
    expect(cleanSaleItems([{ name: "", quantity: "1", unit_price: "10" }])).toBeNull();
  });
  it("prints one receipt line per item and a total line", () => {
    const rows = saleReceiptRows({ receipt_no: "HGA-S-2026-9", buyer_name: "Ama Mensah", sale_date: "2026-12-22", method: "Cash", total: 203, items: [{ name: "Uniform", quantity: 2, unit_price: 85.5 }, { name: "Exercise book", quantity: 10, unit_price: 3.2 }] });
    expect(rows).toHaveLength(3);
    expect(rows[0]?.slice(3)).toEqual(["Uniform", 2, "85.50", "171.00"]);
    expect(rows[2]?.slice(3)).toEqual(["TOTAL PAID · Cash", "", "", "203.00"]);
  });
});
