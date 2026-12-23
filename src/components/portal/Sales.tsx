import { getSales } from "@/lib/ledger";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cedi } from "@/lib/money";
import { downloadPdfReport } from "@/lib/report-pdf";
import {
  SALE_METHODS,
  SALE_RECEIPT_HEAD,
  cleanSaleItems,
  readSaleItems,
  saleReceiptRows,
  saleTotal,
  type SaleItemDraft,
} from "@/lib/shop-sales";

const field = "w-full rounded-lg border bg-background px-3 py-2";
const today = () => new Date().toISOString().slice(0, 10);
const blank = (): SaleItemDraft => ({ name: "", quantity: "1", unit_price: "" });

/** School shop: sell books, uniforms and other items, and give every buyer a receipt. */
export function Sales() {
  const qc = useQueryClient();
  const [rows, setRows] = useState<SaleItemDraft[]>([blank()]);
  const [buyer, setBuyer] = useState("");
  const [studentId, setStudentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState("");
  const [day, setDay] = useState("");
  const [limit, setLimit] = useState(25);
  const students = useQuery({
    queryKey: ["finance-student-directory"],
    queryFn: async () => {
      const r = await supabase.rpc("list_finance_students");
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const sales = useQuery({ queryKey: ["shop-sales"], queryFn: getSales });
  const items = cleanSaleItems(rows);
  const total = items ? saleTotal(items) : 0;
  const all = sales.data ?? [];
  const shown = all.filter(
    (sale) =>
      (!day || sale.sale_date === day) &&
      (!method || sale.method === method) &&
      `${sale.buyer_name} ${sale.receipt_no} ${readSaleItems(sale.items)
        .map((i) => i.name)
        .join(" ")}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const totalShown = shown.reduce((sum, sale) => sum + Math.round(sale.total * 100), 0) / 100;
  const setRow = (index: number, patch: Partial<SaleItemDraft>) =>
    setRows((list) => list.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const printReceipt = (sale: (typeof all)[number]) =>
    downloadPdfReport("Sales Receipt", SALE_RECEIPT_HEAD, saleReceiptRows(sale));

  function chooseStudent(id: string) {
    setStudentId(id);
    const student = students.data?.find((s) => s.id === id);
    if (!buyer.trim() || buyer === students.data?.find((s) => s.id === studentId)?.full_name)
      setBuyer(student?.full_name ?? "");
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!buyer.trim()) {
      toast.error("Enter a buyer’s name.");
      return;
    }
    if (!items) {
      toast.error("Give each item a name, a whole quantity and a price.");
      return;
    }
    const target = e.currentTarget;
    const form = new FormData(target);
    setBusy(true);
    const r = await supabase
      .from("shop_sales")
      .insert({
        buyer_name: buyer.trim(),
        student_id: studentId || null,
        items,
        method: String(form.get("method")),
        sale_date: String(form.get("date")),
      })
      .select("*")
      .single();
    setBusy(false);
    if (r.error) {
      toast.error(r.error.message);
      return;
    }
    toast.success(`Sale recorded · receipt ${r.data.receipt_no}`);
    target.reset();
    setRows([blank()]);
    setBuyer("");
    setStudentId("");
    setQuery("");
    setMethod("");
    setDay("");
    setLimit(25);
    await qc.invalidateQueries({ queryKey: ["shop-sales"] });
    void printReceipt(r.data);
  }

  return (
    <>
      <section className="portal-panel">
        <div className="portal-panel-head">
          <h2>New sale</h2>
        </div>
        <form onSubmit={save} className="portal-panel-body space-y-4">
          <div className="portal-form-grid">
            <label className="portal-field">
              <span>Buyer's name</span>
              <input
                className={field}
                value={buyer}
                onChange={(e) => setBuyer(e.target.value)}
                maxLength={120}
                required
              />
            </label>
            <label className="portal-field">
              <span>Student (optional)</span>
              <select
                className={field}
                value={studentId}
                onChange={(e) => chooseStudent(e.target.value)}
              >
                <option value="">Not for a student</option>
                {students.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} · {s.class_name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {students.isError ? (
            <p role="alert" className="text-sm">
              Students could not be loaded. Please reload the page.
            </p>
          ) : (
            !students.isPending &&
            !students.data?.length && (
              <p className="text-sm text-muted-foreground">No students have been added yet.</p>
            )
          )}
          <div className="space-y-2">
            {rows.map((row, index) => (
              <div key={index} className="sale-item">
                <label className="portal-field">
                  <span>Item {index + 1}</span>
                  <input
                    className={field}
                    placeholder="e.g. School uniform"
                    value={row.name}
                    maxLength={120}
                    onChange={(e) => setRow(index, { name: e.target.value })}
                  />
                </label>
                <div className="sale-amounts">
                  <label className="portal-field">
                    <span>Quantity</span>
                    <input
                      className={field}
                      aria-label={`Quantity for item ${index + 1}`}
                      type="number"
                      min="1"
                      step="1"
                      value={row.quantity}
                      onChange={(e) => setRow(index, { quantity: e.target.value })}
                    />
                  </label>
                  <label className="portal-field">
                    <span>Price each (GHS)</span>
                    <input
                      className={field}
                      aria-label={`Price for item ${index + 1}`}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={row.unit_price}
                      onChange={(e) => setRow(index, { unit_price: e.target.value })}
                    />
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={`Remove item ${index + 1}`}
                    disabled={rows.length === 1}
                    onClick={() => setRows((list) => list.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() => setRows((list) => [...list, blank()])}
            >
              <Plus className="h-3.5 w-3.5" />
              Add another item
            </Button>
          </div>
          <div className="portal-form-grid">
            <label className="portal-field">
              <span>Payment method</span>
              <select name="method" className={field}>
                {SALE_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="portal-field">
              <span>Sale date</span>
              <input
                name="date"
                type="date"
                className={field}
                defaultValue={today()}
                max={today()}
                required
              />
            </label>
          </div>
          <div className="sale-total">
            <p className="text-sm">
              Total to pay <b className="text-lg text-primary">{cedi(total)}</b>
            </p>
            <Button disabled={busy}>{busy ? "Saving…" : "Record sale & download receipt"}</Button>
          </div>
        </form>
      </section>
      <section className="portal-panel">
        <div className="portal-panel-head sales-heading">
          <h2>Sales & receipts</h2>
          {(query || day || method) && (
            <button
              className="portal-text-link"
              onClick={() => {
                setMethod("");
                setDay("");
                setQuery("");
                setLimit(25);
              }}
            >
              <span>Clear filters</span>
            </button>
          )}
        </div>
        <div className="portal-panel-body space-y-4">
          <div className="portal-toolbar sales-filters">
            <label className="portal-field">
              <span>Search sales</span>
              <input
                type="search"
                className={field}
                aria-label="Search sales"
                placeholder="Buyer, item or receipt"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(25);
                }}
              />
            </label>
            <label className="portal-field">
              <span>Sale date</span>
              <input
                aria-label="Filter by sale date"
                type="date"
                value={day}
                max={today()}
                onChange={(e) => {
                  setDay(e.target.value);
                  setLimit(25);
                }}
              />
            </label>
            <label className="portal-field">
              <span>Payment method</span>
              <select
                aria-label="Filter by payment method"
                value={method}
                onChange={(e) => {
                  setMethod(e.target.value);
                  setLimit(25);
                }}
              >
                <option value="">All methods</option>
                {SALE_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <button
              className="portal-btn"
              aria-pressed={day === today()}
              onClick={() => {
                setDay(day === today() ? "" : today());
                setLimit(25);
              }}
            >
              Today
            </button>
          </div>
          {sales.isPending ? (
            <p role="status">Loading receipts…</p>
          ) : sales.isError ? (
            <p role="alert">
              Couldn’t load the sales ledger.{" "}
              <button className="portal-text-link" onClick={() => sales.refetch()}>
                Try again
              </button>
            </p>
          ) : (
            <>
              <div className="portal-fee-summary">
                <span>
                  {query || day || method ? "Matching sales" : "Total sales"}{" "}
                  <b>{cedi(totalShown)}</b>
                </span>
                <span>
                  Receipts <b>{shown.length}</b>
                </span>
              </div>
              <div className="portal-table-wrap receipt-list">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Buyer</th>
                      <th>Items</th>
                      <th>Method</th>
                      <th>Total</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.slice(0, limit).map((sale) => (
                      <tr key={sale.id}>
                        <td>{sale.sale_date}</td>
                        <td>{sale.buyer_name}</td>
                        <td>
                          {readSaleItems(sale.items)
                            .map((i) => `${i.quantity} × ${i.name}`)
                            .join(", ")}
                        </td>
                        <td>{sale.method}</td>
                        <td>{cedi(sale.total)}</td>
                        <td>
                          <Button
                            aria-label={"Download receipt " + sale.receipt_no}
                            variant="ghost"
                            onClick={() => void printReceipt(sale)}
                          >
                            <Download size={15} aria-hidden="true" />
                            {sale.receipt_no}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {shown.length > limit && (
                <button className="portal-btn" onClick={() => setLimit((n) => n + 25)}>
                  Show more receipts
                </button>
              )}
              {!shown.length && (
                <p>{all.length ? "No sales match your search." : "No sales recorded yet."}</p>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
