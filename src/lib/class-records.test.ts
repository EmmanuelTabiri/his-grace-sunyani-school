import { it, expect } from "vitest";
import { resultState, periodChoices, markRemaining, feeSummary } from "./class-records";
it("preserves the absence, note and late pupil when filling a register", () => {
  const rows = [{ id: "one" }, { id: "two" }, { id: "three" }];
  const draft = { two: { status: "late", note: "bus" } };
  const next = markRemaining(rows, draft, [
    { student_id: "one", status: "absent", note: "family called" },
  ]);
  expect(next).toEqual({ two: draft.two, three: { status: "present", note: "" } });
});
it("counts two instalments and excludes another pupil", () => {
  expect(
    feeSummary(
      [{ id: "a", amount: 300, paid_amount: 300 }],
      [{ fee_id: "a" }, { fee_id: "a" }, { fee_id: "b" }],
    ),
  ).toEqual({ balance: 0, receipts: 2 });
  expect(feeSummary([{ id: "a", amount: 300, paid_amount: 100 }], [{ fee_id: "a" }])).toEqual({
    balance: 200,
    receipts: 1,
  });
});
it("shows review status before publication", () => {
  expect(resultState({ published: false, review_status: "submitted" })).toBe("Submitted");
  expect(resultState({ published: false, review_status: "approved" })).toBe("Approved");
  expect(resultState({ published: true, review_status: "approved" })).toBe("Published");
});
it("keeps old term labels separate from the current year", () => {
  const opts = periodChoices([{ term: "Term 1" }, { term: "2025/2026 · Term 1" }], "2026/2027");
  expect(opts).toEqual([
    "2026/2027 · Term 1",
    "2026/2027 · Term 2",
    "2026/2027 · Term 3",
    "Term 1",
    "2025/2026 · Term 1",
  ]);
});
