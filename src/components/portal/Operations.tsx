import { Status } from "./MarkEntry";
import { Download } from "lucide-react";
import { getPayments, getCharges } from "@/lib/ledger";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useSchoolSettings } from "./SchoolSettings";
import { markRemaining, academicPeriod, periodChoices, resultState } from "@/lib/class-records";
import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cedi } from "@/lib/money";
import { attendanceSummary, feeBalance, canPublishResult } from "@/lib/school-operations";
import { downloadPdfReport } from "@/lib/report-pdf";
import type { Tables } from "@/integrations/supabase/types";
const field = "w-full rounded-lg border bg-background px-3 py-2";
const today = () => new Date().toISOString().slice(0, 10);
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="portal-panel">
      <div className="portal-panel-head">
        <h2>{title}</h2>
      </div>
      <div className="portal-panel-body space-y-4">{children}</div>
    </section>
  );
}
function Input({
  label,
  name,
  type = "text",
  value,
}: {
  label: string;
  name: string;
  type?: string;
  value?: string;
}) {
  return (
    <label className="portal-field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={value}
        max={name === "date" && type === "date" ? today() : undefined}
        step={type === "number" ? "0.01" : undefined}
        min={type === "number" ? "0.01" : undefined}
        required
        className={field}
      />
    </label>
  );
}
export function Attendance({
  userId,
  leader,
  studentId,
}: {
  userId: string;
  leader: boolean;
  studentId?: string;
}) {
  const qc = useQueryClient();
  const [klass, setKlass] = useState("");
  const [date, setDate] = useState(today());
  const [from, setFrom] = useState(today().slice(0, 7) + "-01");
  const [to, setTo] = useState(today());
  const [draft, setDraft] = useState<Record<string, { status: string; note: string }>>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");
  const hasEdits = Object.keys(draft).length > 0;
  const canSwitch = () => !hasEdits || window.confirm("Discard unsaved attendance changes?");
  const students = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const r = await supabase.from("students").select("*").order("full_name");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const assignments = useQuery({
    queryKey: ["attendance-assignments", userId],
    enabled: !studentId && !leader,
    queryFn: async () => {
      const r = await supabase
        .from("teacher_assignments")
        .select("class_name")
        .eq("teacher_id", userId);
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const classes = [
    ...new Set(
      (students.data ?? [])
        .filter((s) => leader || assignments.data?.some((a) => a.class_name === s.class_name))
        .map((s) => s.class_name),
    ),
  ].sort();
  const c = klass || classes[0] || "";
  const registerDate = date || today();
  const records = useQuery({
    queryKey: ["attendance", studentId, c, from, to, date],
    queryFn: async () => {
      let q = supabase
        .from("attendance")
        .select("*")
        .gte("attendance_date", from && from < registerDate ? from : registerDate)
        .lte("attendance_date", to && to > registerDate ? to : registerDate)
        .order("attendance_date", { ascending: false });
      q = studentId ? q.eq("student_id", studentId) : q.eq("class_name", c);
      const r = await q;
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const rows = (students.data ?? []).filter((s) => s.class_name === c && s.active);
  const history = (records.data ?? []).filter(
    (r) => !!from && !!to && r.attendance_date >= from && r.attendance_date <= to,
  );
  const summary = attendanceSummary(history);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const values = rows.flatMap((s) => {
      const existing = records.data?.find(
        (r) => r.student_id === s.id && r.attendance_date === date,
      );
      const v = draft[s.id] ?? existing;
      return v?.status
        ? [
            {
              student_id: s.id,
              class_name: c,
              attendance_date: date,
              status: v.status,
              note: v.note,
              recorded_by: userId,
            },
          ]
        : [];
    });
    if (!values.length) {
      toast.error("Choose attendance statuses first");
      setBusy(false);
      return;
    }
    const r = await supabase
      .from("attendance")
      .upsert(values, { onConflict: "student_id,attendance_date" });
    setBusy(false);
    if (r.error) toast.error(r.error.message);
    else {
      const note =
        values.length === rows.length
          ? "Attendance saved for the whole class"
          : values.length + " saved · " + (rows.length - values.length) + " still unmarked";
      toast.success(note);
      setSaved(note);
      setDraft({});
      await qc.invalidateQueries({ queryKey: ["attendance"] });
    }
  }
  return (
    <>
      {!studentId && (
        <Panel title="Daily class register">
          <form onSubmit={save} className="space-y-4 register-form">
            <div className="portal-toolbar register-filters">
              <label className="portal-field">
                <span>Class</span>
                <select
                  aria-label="Attendance class"
                  className={field}
                  value={c}
                  onChange={(e) => {
                    if (!canSwitch()) return;
                    setSaved("");
                    setKlass(e.target.value);
                    setDraft({});
                  }}
                >
                  {classes.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="portal-field">
                <span>Register date</span>
                <input
                  required
                  aria-label="Attendance date"
                  type="date"
                  max={today()}
                  value={date}
                  onChange={(e) => {
                    if (!canSwitch()) return;
                    setSaved("");
                    setDate(e.target.value);
                    setDraft({});
                  }}
                  className={field}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                disabled={
                  !rows.length ||
                  students.isFetching ||
                  records.isFetching ||
                  records.isError ||
                  busy
                }
                onClick={() =>
                  setDraft(
                    markRemaining(
                      rows,
                      draft,
                      (records.data ?? []).filter((r) => r.attendance_date === date),
                    ),
                  )
                }
              >
                Mark remaining present
              </Button>
            </div>
            {!classes.length && <p>No classes assigned yet.</p>}
            <div className="portal-table-wrap register">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Attendance</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => {
                    const v =
                      draft[s.id] ??
                      records.data?.find(
                        (r) => r.student_id === s.id && r.attendance_date === date,
                      );
                    return (
                      <tr key={s.id}>
                        <td>{s.full_name}</td>
                        <td>
                          <select
                            className={field}
                            aria-label={`Attendance for ${s.full_name}`}
                            value={v?.status ?? ""}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                [s.id]: { status: e.target.value, note: v?.note ?? "" },
                              })
                            }
                          >
                            <option value="">Not marked</option>
                            {["present", "absent", "late", "excused"].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            className={field}
                            placeholder="Note (optional)"
                            aria-label={`Attendance note for ${s.full_name}`}
                            value={v?.note ?? ""}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                [s.id]: { status: v?.status ?? "", note: e.target.value },
                              })
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="register-footer">
              <p role="status">
                {hasEdits
                  ? rows.filter(
                      (s) =>
                        !(
                          draft[s.id] ??
                          records.data?.find(
                            (r) => r.student_id === s.id && r.attendance_date === date,
                          )
                        )?.status,
                    ).length + " unmarked · Unsaved changes"
                  : saved}
              </p>
              <Button
                disabled={
                  busy ||
                  !rows.length ||
                  !hasEdits ||
                  records.isFetching ||
                  records.isError ||
                  !date
                }
              >
                {busy ? "Saving…" : "Save attendance"}
              </Button>
            </div>
          </form>
        </Panel>
      )}
      <Panel title="Attendance summary">
        <div className="portal-toolbar range-filters">
          <InputDate label="Attendance from" value={from} change={setFrom} />
          <InputDate label="Attendance to" value={to} change={setTo} />
          <Button
            variant="outline"
            disabled={
              !history.length || !from || !to || from > to || records.isFetching || records.isError
            }
            onClick={() =>
              downloadPdfReport(
                "Attendance Summary",
                ["Date", "Student", "Class", "Status", "Note"],
                history.map((r) => [
                  r.attendance_date,
                  students.data?.find((s) => s.id === r.student_id)?.full_name,
                  r.class_name,
                  r.status,
                  r.note,
                ]),
              )
            }
          >
            Download PDF
          </Button>
        </div>
        {(!from || !to || from > to) && (
          <p role="alert" className="portal-notice">
            Choose a start date and an end date on or after it.
          </p>
        )}
        <div className="portal-fee-summary attendance-totals">
          <span>
            Present: <b>{summary.present}</b>
          </span>
          <span>
            Absent: <b>{summary.absent}</b>
          </span>
          <span>
            Late: <b>{summary.late}</b>
          </span>
          <span>
            Excused: <b>{summary.excused}</b>
          </span>
          <span>
            Attendance: <b>{summary.rate === null ? "—" : summary.rate + "%"}</b>
          </span>
        </div>
        {records.isError && <p role="alert">Attendance could not be loaded.</p>}
        <div className="portal-table-wrap attendance-history">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Status</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.id}>
                  <td data-label="Date" data-primary="">
                    {new Intl.DateTimeFormat("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Africa/Accra",
                    }).format(new Date(r.attendance_date))}
                  </td>
                  <td data-label="Student" data-full="">
                    {students.data?.find((s) => s.id === r.student_id)?.full_name}
                  </td>
                  <td data-label="Status" data-badge="">
                    <span
                      className={`portal-badge ${r.status === "absent" ? "portal-badge-red" : "portal-badge-blue"}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td data-label="Note" data-empty={!r.note} data-full="">
                    {r.note || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!history.length && <p>No attendance recorded for these dates.</p>}
      </Panel>
    </>
  );
}
function InputDate({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
}) {
  return (
    <label className="portal-field">
      <span>{label}</span>
      <input
        aria-label={label}
        type="date"
        value={value}
        onChange={(e) => change(e.target.value)}
        className={field}
      />
    </label>
  );
}
export function FamilyRecord({ student }: { student: Tables<"students"> }) {
  return (
    <Panel title="Student & family record">
      <dl className="grid gap-4 sm:grid-cols-2">
        {[
          ["Student", student.full_name],
          ["Class", student.class_name],
          ["Guardian", student.guardian_name],
          ["Guardian phone", student.guardian_phone],
          ["Guardian email", student.guardian_email],
          ["Emergency contact", student.emergency_name],
          ["Emergency phone", student.emergency_phone],
          ["Relationship", student.emergency_relationship],
          ["Medical / emergency notes", student.medical_notes],
        ].map(([label, v]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold whitespace-pre-wrap break-words">{v || "Not provided"}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
export function Payments({ admin, studentId }: { admin: boolean; studentId?: string }) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [receiptQuery, setReceiptQuery] = useState("");
  const [chargeForm, showCharge] = useState(false);
  const [issued, setIssued] = useState("");
  const fees = useQuery({
    queryKey: ["fees", "charges"],
    queryFn: getCharges,
  });
  const students = useQuery({
    queryKey: ["payment-student-directory", admin, studentId],
    enabled: admin || !!studentId,
    queryFn: async () => {
      if (admin) {
        const r = await supabase.rpc("list_finance_students");
        if (r.error) throw r.error;
        return r.data;
      }
      const r = await supabase
        .from("students")
        .select("id,full_name,class_name")
        .eq("id", studentId ?? "");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const payments = useQuery({
    queryKey: ["fee-payments"],
    queryFn: getPayments,
  });
  const directory = new Map((students.data ?? []).map((s) => [s.id, s]));
  const byId = (id: string) => directory.get(id);
  const all = (fees.data ?? []).filter((f) => !studentId || f.student_id === studentId);
  const visible = all.filter((f) =>
    `${byId(f.student_id)?.full_name ?? ""} ${f.description}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const charge = all.find((f) => f.id === selected);
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    const r = await supabase.from("fees").insert({
      student_id: String(f.get("student")),
      description: String(f.get("description")),
      amount: Number(f.get("amount")),
    });
    setBusy(false);
    if (r.error) toast.error(r.error.message);
    else {
      toast.success("Charge added");
      form.reset();
      showCharge(false);
      await qc.invalidateQueries({ queryKey: ["fees"] });
    }
  }
  async function pay(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const r = await supabase.rpc("record_fee_payment", {
      _fee_id: selected,
      _amount: Number(f.get("amount")),
      _method: String(f.get("method")),
      _date: String(f.get("date")),
    });
    setBusy(false);
    if (r.error) toast.error(r.error.message);
    else {
      toast.success("Payment recorded and receipt created");
      setIssued(r.data ?? "");
      setSelected("");
      setReceiptQuery("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["fees"] }),
        qc.invalidateQueries({ queryKey: ["fee-payments"] }),
      ]);
    }
  }
  const feeIndex = new Map(all.map((f) => [f.id, f]));
  const history = (payments.data ?? []).filter((p) => {
    const f = feeIndex.get(p.fee_id);
    return (
      !!f &&
      [p.receipt_no, p.payment_date, p.method, f.description, byId(f.student_id)?.full_name]
        .join(" ")
        .toLowerCase()
        .includes(receiptQuery.trim().toLowerCase())
    );
  });
  const latest = (payments.data ?? []).find((p) => p.id === issued);
  function receipt(p: Tables<"fee_payments">) {
    const f = feeIndex.get(p.fee_id);
    if (!f) return;
    const student = byId(f.student_id);
    return downloadPdfReport(
      "Payment Receipt " + p.receipt_no,
      ["Receipt", "Student", "Class", "Description", "Date", "Method", "Paid (GHS)"],
      [
        [
          p.receipt_no,
          student?.full_name,
          student?.class_name,
          f.description,
          p.payment_date,
          p.method,
          Number(p.amount).toFixed(2),
        ],
      ],
    );
  }
  if (fees.isError || students.isError || payments.isError)
    return (
      <p role="alert" className="portal-notice">
        Couldn’t load all payment records.{" "}
        <button
          className="underline"
          onClick={() => {
            fees.refetch();
            students.refetch();
            payments.refetch();
          }}
        >
          Try again
        </button>
      </p>
    );
  if (fees.isPending || payments.isPending || students.isPending)
    return <p>Loading charges and receipts…</p>;
  return (
    <>
      {admin && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            className="portal-btn"
            aria-expanded={chargeForm}
            onClick={() => showCharge(!chargeForm)}
          >
            {chargeForm ? "Close form" : "+ New charge"}
          </button>
          {latest && (
            <button className="btn-primary" onClick={() => receipt(latest)}>
              Download {latest.receipt_no}
            </button>
          )}
        </div>
      )}
      {admin && chargeForm && (
        <Panel title="Add charge">
          <form onSubmit={add} className="portal-form-grid">
            <label className="portal-field">
              <span>Student</span>
              <select name="student" className={field} required>
                <option value="">Choose student</option>
                {students.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} · {s.class_name}
                  </option>
                ))}
              </select>
            </label>
            <Input label="Description" name="description" />
            <Input label="Charge (GHS)" name="amount" type="number" />
            <div className="portal-form-actions">
              <Button disabled={busy}>Add charge</Button>
            </div>
          </form>
        </Panel>
      )}
      <Panel title="Charges & balances">
        <div className="portal-fee-summary">
          <span>
            Charges <b>{cedi(all.reduce((n, f) => n + f.amount, 0))}</b>
          </span>
          <span>
            Received <b>{cedi(all.reduce((n, f) => n + f.paid_amount, 0))}</b>
          </span>
          <span>
            Balance <b>{cedi(all.reduce((n, f) => n + feeBalance(f.amount, f.paid_amount), 0))}</b>
          </span>
        </div>
        <input
          className={field}
          aria-label="Search charges"
          placeholder="Search student or charge"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="portal-table-wrap payment-grid">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Charge</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Balance</th>
                {admin && <th>Payment</th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((f) => (
                <tr key={f.id}>
                  <td>{byId(f.student_id)?.full_name ?? "Student"}</td>
                  <td>
                    {f.description}
                    {f.paid_amount > 0 && f.paid_amount < f.amount && (
                      <span className="portal-badge portal-badge-gold ml-2">Part paid</span>
                    )}
                  </td>
                  <td>{cedi(f.amount)}</td>
                  <td>{cedi(f.paid_amount)}</td>
                  <td>{cedi(feeBalance(f.amount, f.paid_amount))}</td>
                  {admin && (
                    <td>
                      {f.paid_amount >= f.amount ? (
                        <span className="portal-badge portal-badge-green">Paid in full</span>
                      ) : (
                        <button
                          className="portal-text-link"
                          onClick={() => {
                            setSelected(f.id);
                            setIssued("");
                          }}
                        >
                          Record payment
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <p>{query ? "No charges match your search." : "No charges recorded."}</p>
        )}
      </Panel>
      {charge && admin && (
        <Dialog
          open
          onOpenChange={(v) => {
            if (!v && !busy) setSelected("");
          }}
        >
          <DialogContent className="portal-app portal-dialog">
            <DialogTitle>Payment for {byId(charge.student_id)?.full_name}</DialogTitle>
            <DialogDescription>
              {charge.description} · {byId(charge.student_id)?.class_name}
              <br />
              Balance <strong>{cedi(feeBalance(charge.amount, charge.paid_amount))}</strong>
            </DialogDescription>
            <form key={charge.id} onSubmit={pay} className="portal-form-grid">
              <label className="portal-field">
                <span>Payment (GHS)</span>
                <input
                  name="amount"
                  className={field}
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={feeBalance(charge.amount, charge.paid_amount)}
                  required
                />
              </label>
              <Input label="Payment date" type="date" name="date" value={today()} />
              <label className="portal-field portal-field-full">
                <span>Payment method</span>
                <select name="method" className={field}>
                  <option>Cash</option>
                  <option>Mobile Money</option>
                  <option>Bank transfer</option>
                </select>
              </label>
              <div className="portal-form-actions portal-field-full">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setSelected("")}
                >
                  Cancel
                </Button>
                <Button disabled={busy}>{busy ? "Saving…" : "Record payment"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
      <Panel title="Receipt history">
        <input
          className={field}
          aria-label="Find a receipt"
          placeholder="Receipt, name, method or date"
          value={receiptQuery}
          onChange={(e) => setReceiptQuery(e.target.value)}
        />
        <div className="portal-table-wrap receipt-list">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Charge</th>
                <th>Method</th>
                <th>Paid</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {history.map((p) => {
                const f = feeIndex.get(p.fee_id);
                const student = f ? byId(f.student_id) : undefined;
                return (
                  <tr key={p.id}>
                    <td>{p.payment_date}</td>
                    <td>{student?.full_name ?? "Student"}</td>
                    <td>{f?.description}</td>
                    <td>{p.method}</td>
                    <td>{cedi(p.amount)}</td>
                    <td>
                      <Button
                        aria-label={"Download receipt " + p.receipt_no}
                        variant="ghost"
                        onClick={() => receipt(p)}
                      >
                        <Download size={15} aria-hidden="true" />
                        {p.receipt_no}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!history.length && (
          <p>{receiptQuery ? "No matching receipts." : "No payments recorded yet."}</p>
        )}
      </Panel>
    </>
  );
}
export function ResultReview({
  userId,
  leader,
  studentId,
}: {
  userId: string;
  leader: boolean;
  studentId?: string;
}) {
  const qc = useQueryClient();
  const { data: settings } = useSchoolSettings();
  const [picked, setTerm] = useState("");
  const term =
    picked || (settings ? academicPeriod(settings.academic_year, settings.current_term) : "");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const marks = useQuery({
    queryKey: ["marks"],
    queryFn: async () => {
      const r = await supabase
        .from("marks")
        .select("*, students(full_name,class_name)")
        .order("created_at", { ascending: false });
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const rows = (marks.data ?? []).filter(
    (m) =>
      m.term === term &&
      (studentId || !filter || resultState(m) === filter) &&
      (!studentId || m.student_id === studentId),
  );
  async function change(id: string, values: { review_status?: string; published?: boolean }) {
    setBusy(true);
    const r = await supabase.from("marks").update(values).eq("id", id);
    setBusy(false);
    if (r.error) toast.error(r.error.message);
    else {
      toast.success("Result updated");
      await qc.invalidateQueries({ queryKey: ["marks"] });
    }
  }
  if (marks.isError)
    return (
      <p role="alert">
        Results could not be loaded. <button onClick={() => marks.refetch()}>Retry</button>
      </p>
    );
  return (
    <Panel title={studentId ? "Term report card" : "Results review"}>
      <div className="portal-toolbar review-filters">
        <label className="portal-field">
          <span>Reporting period</span>
          <select
            aria-label="Report card term"
            className={field}
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          >
            {settings &&
              periodChoices(
                (marks.data ?? []).filter((m) => !studentId || m.student_id === studentId),
                settings.academic_year,
              ).map((t) => (
                <option key={t} value={t}>
                  {t.includes(" · ") ? t : "Earlier records · " + t}
                </option>
              ))}
          </select>
        </label>
        {!studentId && (
          <label className="portal-field">
            <span>Result status</span>
            <select
              className={field}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Result status"
            >
              <option value="">All statuses</option>
              {["Draft", "Submitted", "Approved", "Published"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        {studentId && (
          <Button
            variant="outline"
            disabled={!rows.length}
            onClick={() =>
              downloadPdfReport(
                `Report Card — ${rows[0]?.students?.full_name ?? ""} — ${term}`,
                ["Subject", "Assessment", "Score", "Maximum", "Teacher comment"],
                rows.map((m) => [m.subject, m.assessment, m.score, m.max_score, m.comment]),
              )
            }
          >
            Download report card
          </Button>
        )}
      </div>
      <div className="portal-table-wrap record-list review-list">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Subject</th>
              <th>Assessment</th>
              <th>Score</th>
              <th>Comment</th>
              {!studentId && (
                <>
                  <th>Status</th>
                  <th>Review</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td data-label="Student" data-primary="">
                  {m.students?.full_name}
                </td>
                <td data-label="Subject">{m.subject}</td>
                <td data-label="Assessment">{m.assessment}</td>
                <td data-label="Score">
                  {m.score}/{m.max_score}
                </td>
                <td data-label="Feedback" data-full="">
                  {m.comment || "—"}
                </td>
                {!studentId && (
                  <>
                    <td data-label="Status" data-badge="">
                      <Status mark={m} />
                    </td>
                    <td data-label="Actions" data-actions="">
                      <div className="flex flex-wrap gap-2">
                        {m.review_status === "draft" && (leader || m.teacher_id === userId) && (
                          <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => change(m.id, { review_status: "submitted" })}
                          >
                            Submit for review
                          </Button>
                        )}
                        {leader && m.review_status === "submitted" && (
                          <>
                            <Button
                              disabled={busy}
                              onClick={() => change(m.id, { review_status: "approved" })}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              disabled={busy}
                              onClick={() => change(m.id, { review_status: "draft" })}
                            >
                              Return to draft
                            </Button>
                          </>
                        )}
                        {canPublishResult(leader, m.review_status) && (
                          <Button
                            disabled={busy}
                            onClick={() => change(m.id, { published: !m.published })}
                          >
                            {m.published ? "Unpublish" : "Publish"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p>No results for this term.</p>}
    </Panel>
  );
}
export function Calendar({ leader }: { leader: boolean }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const rows = useQuery({
    queryKey: ["school-calendar"],
    queryFn: async () => {
      const r = await supabase.from("school_calendar").select("*").order("starts_on");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const students = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const r = await supabase.from("students").select("*").order("full_name");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const classes = [...new Set(students.data?.map((s) => s.class_name))].sort();
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    const audience = String(f.get("audience"));
    const r = await supabase.from("school_calendar").insert({
      title: String(f.get("title")),
      kind: String(f.get("kind")),
      starts_on: String(f.get("start")),
      ends_on: String(f.get("end")),
      details: String(f.get("details")),
      class_name: audience.startsWith("class:") ? audience.slice(6) : null,
      target_student_id: audience.startsWith("student:") ? audience.slice(8) : null,
    });
    setBusy(false);
    if (r.error) toast.error(r.error.message);
    else {
      toast.success("Calendar entry saved");
      form.reset();
      await qc.invalidateQueries({ queryKey: ["school-calendar"] });
    }
  }
  return (
    <Panel title="School calendar">
      {leader && (
        <form onSubmit={add} className="portal-form-grid">
          <Input label="Calendar title" name="title" />
          <label className="portal-field">
            <span>Type</span>
            <select name="kind" className={field}>
              <option value="event">Event</option>
              <option value="holiday">Holiday</option>
              <option value="exam">Exam</option>
            </select>
          </label>
          <Input label="Start date" name="start" type="date" />
          <Input label="End date" name="end" type="date" />
          <label className="portal-field portal-field-full">
            <span>Calendar audience</span>
            <select name="audience" className={field}>
              <option value="">Whole school</option>
              {classes.map((c) => (
                <option key={c} value={"class:" + c}>
                  {c}
                </option>
              ))}
              {students.data?.map((s) => (
                <option key={s.id} value={"student:" + s.id}>
                  {s.full_name} · family
                </option>
              ))}
            </select>
          </label>
          <label className="portal-field portal-field-full">
            <span>Details</span>
            <textarea name="details" className={field} />
          </label>
          <div className="portal-form-actions portal-field-full">
            <Button disabled={busy}>Add calendar entry</Button>
          </div>
        </form>
      )}
      {rows.data?.map((r) => (
        <article key={r.id} className="border-b py-3">
          <div className="flex justify-between gap-3">
            <h3 className="font-bold">{r.title}</h3>
            {leader && (
              <Button
                variant="ghost"
                onClick={async () => {
                  if (!confirm("Remove this calendar entry?")) return;
                  const result = await supabase.from("school_calendar").delete().eq("id", r.id);
                  if (result.error) toast.error(result.error.message);
                  else await qc.invalidateQueries({ queryKey: ["school-calendar"] });
                }}
              >
                Remove
              </Button>
            )}
          </div>
          <p className="text-muted-foreground">
            {r.kind} · {r.starts_on}
            {r.ends_on !== r.starts_on ? " – " + r.ends_on : ""} ·{" "}
            {r.class_name ?? (r.target_student_id ? "Selected family" : "Whole school")}
          </p>
          <p className="whitespace-pre-wrap">{r.details}</p>
        </article>
      ))}
      {!rows.data?.length && <p>No calendar entries yet.</p>}
    </Panel>
  );
}
