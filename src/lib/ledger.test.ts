import { it, expect } from "vitest";
import { readLedger } from "./ledger";

it("includes older receipts even if the server applies a smaller page limit", async () => {
  const records = Array.from({ length: 1120 }, (_, i) => ({ id: String(i), amount: i + 1 }));
  const rows = await readLedger(async (from, to) => ({
    data: records.slice(from, Math.min(to + 1, from + 200)),
    count: records.length,
    error: null,
  }));
  expect(rows).toEqual(records);
});
it("rejects a partial ledger if a later page fails", async () => {
  await expect(
    readLedger(async (from) => ({
      data: from ? null : [{ id: "first" }],
      error: from ? new Error("offline") : null,
      count: 2,
    })),
  ).rejects.toThrow("offline");
});
it("rejects overlapping pages during a concurrent change", async () => {
  await expect(
    readLedger(async () => ({ data: [{ id: "same" }], count: 2, error: null })),
  ).rejects.toThrow("changed");
});
it("allows a verified empty balance but rejects a missing count", async () => {
  await expect(readLedger(async () => ({ data: [], count: 0, error: null }))).resolves.toEqual([]);
  await expect(readLedger(async () => ({ data: [], count: null, error: null }))).rejects.toThrow(
    "verify",
  );
});
