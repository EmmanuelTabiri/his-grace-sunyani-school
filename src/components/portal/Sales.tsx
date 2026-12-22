import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cedi } from "@/lib/money";
import { downloadPdfReport } from "@/lib/report-pdf";
import { SALE_METHODS, SALE_RECEIPT_HEAD, cleanSaleItems, readSaleItems, saleReceiptRows, saleTotal, type SaleItemDraft } from "@/lib/shop-sales";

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
  const students = useQuery({ queryKey: ["finance-student-directory"], queryFn: async () => { const r = await supabase.rpc("list_finance_students"); if (r.error) throw r.error; return r.data; } });
  const sales = useQuery({ queryKey: ["shop-sales"], queryFn: async () => { const r = await supabase.from("shop_sales").select("*").order("created_at", { ascending: false }).limit(500); if (r.error) throw r.error; return r.data; } });
  const items = cleanSaleItems(rows);
  const total = items ? saleTotal(items) : 0;
  const all = sales.data ?? [];
  const shown = all.filter((sale) => `${sale.buyer_name} ${sale.receipt_no} ${readSaleItems(sale.items).map((i) => i.name).join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  const todayTotal = all.filter((sale) => sale.sale_date === today()).reduce((n, sale) => n + Number(sale.total), 0);
  const setRow = (index: number, patch: Partial<SaleItemDraft>) => setRows((list) => list.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const printReceipt = (sale: (typeof all)[number]) => downloadPdfReport("Sales Receipt", SALE_RECEIPT_HEAD, saleReceiptRows(sale));

  function chooseStudent(id: string) {
    setStudentId(id);
    const student = students.data?.find((s) => s.id === id);
    if (student && !buyer.trim()) setBuyer(student.full_name);
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!items) { toast.error("Give each item a name, a whole quantity and a price."); return; }
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const r = await supabase.from("shop_sales").insert({ buyer_name: buyer, student_id: studentId || null, items, method: String(form.get("method")), sale_date: String(form.get("date")) }).select("*").single();
    setBusy(false);
    if (r.error) { toast.error(r.error.message); return; }
    toast.success(`Sale recorded · receipt ${r.data.receipt_no}`);
    setRows([blank()]); setBuyer(""); setStudentId("");
    await qc.invalidateQueries({ queryKey: ["shop-sales"] });
    void printReceipt(r.data);
  }

  return <>
    <section className="portal-panel">
      <div className="portal-panel-head"><h2>New sale</h2></div>
      <form onSubmit={save} className="portal-panel-body space-y-4">
        <div className="portal-form-grid">
          <label className="portal-field"><span>Buyer's name</span><input className={field} value={buyer} onChange={(e) => setBuyer(e.target.value)} maxLength={120} required /></label>
          <label className="portal-field"><span>Student (optional)</span><select className={field} value={studentId} onChange={(e) => chooseStudent(e.target.value)}><option value="">Not for a student</option>{students.data?.map((s) => <option key={s.id} value={s.id}>{s.full_name} · {s.class_name}</option>)}</select></label>
        </div>
        {students.isError ? <p role="alert" className="text-sm">Students could not be loaded. Please reload the page.</p> : !students.isPending && !students.data?.length && <p className="text-sm text-muted-foreground">No students have been added yet.</p>}
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_90px_130px_auto]">
              <label className="portal-field col-span-2 sm:col-span-1"><span>Item {index + 1}</span><input className={field} placeholder="e.g. School uniform" value={row.name} maxLength={120} onChange={(e) => setRow(index, { name: e.target.value })} /></label>
              <div className="col-span-2 grid grid-cols-[90px_minmax(0,1fr)_auto] items-end gap-2 sm:contents">
                <label className="portal-field"><span>Quantity</span><input className={field} aria-label={`Quantity for item ${index + 1}`} type="number" min="1" step="1" value={row.quantity} onChange={(e) => setRow(index, { quantity: e.target.value })} /></label>
                <label className="portal-field"><span>Price each (GHS)</span><input className={field} aria-label={`Price for item ${index + 1}`} type="number" min="0.01" step="0.01" value={row.unit_price} onChange={(e) => setRow(index, { unit_price: e.target.value })} /></label>
                <Button type="button" variant="ghost" aria-label={`Remove item ${index + 1}`} disabled={rows.length === 1} onClick={() => setRows((list) => list.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => setRows((list) => [...list, blank()])}><Plus className="h-3.5 w-3.5" />Add another item</Button>
        </div>
        <div className="portal-form-grid">
          <label className="portal-field"><span>Payment method</span><select name="method" className={field}>{SALE_METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="portal-field"><span>Sale date</span><input name="date" type="date" className={field} defaultValue={today()} max={today()} required /></label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">Total to pay <b className="text-lg text-primary">{cedi(total)}</b></p>
          <Button disabled={busy}>{busy ? "Saving…" : "Save sale & give receipt"}</Button>
        </div>
      </form>
    </section>
    <section className="portal-panel">
      <div className="portal-panel-head"><h2>Sales & receipts</h2></div>
      <div className="portal-panel-body space-y-4">
        <div className="portal-fee-summary"><span>Sold today <b>{cedi(todayTotal)}</b></span><span>Receipts given <b>{all.length}</b></span></div>
        <input className={field} aria-label="Search sales" placeholder="Search buyer, item or receipt" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="portal-table-wrap"><table><thead><tr><th>Date</th><th>Buyer</th><th>Items</th><th>Method</th><th>Total</th><th>Receipt</th></tr></thead>
          <tbody>{shown.map((sale) => <tr key={sale.id}><td>{sale.sale_date}</td><td>{sale.buyer_name}</td><td>{readSaleItems(sale.items).map((i) => `${i.quantity} × ${i.name}`).join(", ")}</td><td>{sale.method}</td><td>{cedi(sale.total)}</td><td><Button variant="ghost" onClick={() => void printReceipt(sale)}>{sale.receipt_no}</Button></td></tr>)}</tbody></table></div>
        {sales.isError ? <p>Sales could not be loaded. Please reload the page.</p> : !shown.length && <p>{all.length ? "No sales match your search." : "No sales recorded yet."}</p>}
      </div>
    </section>
  </>;
}
