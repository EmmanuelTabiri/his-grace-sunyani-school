import { supabase } from "@/integrations/supabase/client";

type Page<T> = { data: T[] | null; error: unknown; count: number | null };

// A response can stop at the provider's page limit. Refuse a partial or
// overlapping ledger so the UI never presents it as a complete balance.
export async function readLedger<T extends { id: string }>(
  page: (from: number, to: number) => PromiseLike<Page<T>>,
): Promise<T[]> {
  const rows: T[] = [];
  const seen = new Set<string>();
  let expected: number | null = null;
  do {
    const { data, error, count } = await page(rows.length, rows.length + 499);
    if (error) throw error;
    expected ??= count;
    if (!data || count === null || count !== expected || (!data.length && rows.length < count))
      throw new Error("Cannot verify the complete ledger.");
    for (const entry of data) {
      if (seen.has(entry.id)) throw new Error("The ledger changed while loading.");
      seen.add(entry.id);
      rows.push(entry);
    }
  } while (rows.length < expected);
  if (rows.length !== expected) throw new Error("Incomplete ledger.");
  return rows;
}

export const getCharges = () =>
  readLedger((from, to) =>
    supabase
      .from("fees")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
export const getStaffFees = () =>
  readLedger((from, to) =>
    supabase
      .from("fees")
      .select("*, students(full_name, class_name)", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
export const getPayments = () =>
  readLedger((from, to) =>
    supabase
      .from("fee_payments")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
export const getSales = () =>
  readLedger((from, to) =>
    supabase
      .from("shop_sales")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
