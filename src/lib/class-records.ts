export type RecordState = { published: boolean; review_status: string };
export function resultState(mark: RecordState) {
  if (mark.published) return "Published";
  if (mark.review_status === "approved") return "Approved";
  if (mark.review_status === "submitted") return "Submitted";
  return "Draft";
}
export function feeSummary(
  fees: { id: string; amount: number; paid_amount: number }[],
  payments: { fee_id: string }[],
) {
  const ids = new Set(fees.map((f) => f.id));
  return {
    balance:
      fees.reduce((n, f) => n + Math.round(f.amount * 100) - Math.round(f.paid_amount * 100), 0) /
      100,
    receipts: payments.filter((p) => ids.has(p.fee_id)).length,
  };
}
export function markRemaining(
  rows: { id: string }[],
  draft: Record<string, { status: string; note: string }>,
  existing: { student_id: string; status: string; note: string }[],
) {
  const next = { ...draft };
  for (const s of rows) {
    const v = draft[s.id] ?? existing.find((r) => r.student_id === s.id);
    if (!v?.status) next[s.id] = { status: "present", note: v?.note ?? "" };
  }
  return next;
}
export function academicPeriod(year: string, term: string) {
  return year + " · " + term;
}
export function termName(value: string) {
  return value.split(" · ").at(-1) ?? value;
}
export function yearName(value: string) {
  return value.includes(" · ") ? value.split(" · ")[0] : "Earlier records";
}
export function periodChoices(values: { term: string }[], year: string) {
  return [
    ...new Set([
      ...["Term 1", "Term 2", "Term 3"].map((t) => academicPeriod(year, t)),
      ...values.map((v) => v.term),
    ]),
  ];
}
