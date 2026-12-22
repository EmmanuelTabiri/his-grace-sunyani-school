CREATE OR REPLACE FUNCTION public.is_finance() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT public.role_of(auth.uid(), 'admin') OR public.role_of(auth.uid(), 'accountant') $$;
REVOKE EXECUTE ON FUNCTION public.is_finance() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_finance() TO authenticated, service_role;

-- Fees: administrators and accountants manage charges; only administrators delete them.
DROP POLICY "admin manage fees" ON public.fees;
DROP POLICY "linked read fees" ON public.fees;
CREATE POLICY "finance or linked read fees" ON public.fees FOR SELECT TO authenticated
  USING ((select public.is_finance()) OR public.can_view_student(student_id));
CREATE POLICY "finance add fees" ON public.fees FOR INSERT TO authenticated
  WITH CHECK ((select public.is_finance()));
CREATE POLICY "finance update fees" ON public.fees FOR UPDATE TO authenticated
  USING ((select public.is_finance())) WITH CHECK ((select public.is_finance()));
CREATE POLICY "admin delete fees" ON public.fees FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

ALTER POLICY payment_read ON public.fee_payments
  USING ((select public.is_finance()) OR EXISTS (SELECT 1 FROM public.fees f WHERE f.id = fee_payments.fee_id AND public.can_view_student(f.student_id)));

CREATE POLICY "accountant read students" ON public.students FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'accountant'::public.app_role)));

CREATE OR REPLACE FUNCTION public.record_fee_payment(_fee_id uuid, _amount numeric, _method text, _date date)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE f public.fees; payment_id uuid; BEGIN
  IF NOT public.is_finance() THEN RAISE EXCEPTION 'Administrator or accountant access required'; END IF;
  SELECT * INTO f FROM public.fees WHERE id=_fee_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Charge not found'; END IF;
  IF _amount IS NULL OR _amount<=0 OR _amount<>round(_amount,2) OR _amount>f.amount-f.paid_amount THEN RAISE EXCEPTION 'Payment must be positive and cannot exceed the balance'; END IF;
  IF _date IS NULL OR _date>CURRENT_DATE OR _method NOT IN ('Cash','Mobile Money','Bank transfer') THEN RAISE EXCEPTION 'Choose a valid date and payment method'; END IF;
  INSERT INTO public.fee_payments(fee_id,amount,method,payment_date,recorded_by) VALUES(_fee_id,_amount,_method,_date,auth.uid()) RETURNING id INTO payment_id;
  UPDATE public.fees SET payment_method=_method,paid_on=_date WHERE id=_fee_id;
  RETURN payment_id;
END $$;

-- School shop sales: an add-only receipt ledger for books, uniforms and other items.
CREATE TABLE public.shop_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_no text NOT NULL DEFAULT '' UNIQUE,
  buyer_name text NOT NULL,
  student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  items jsonb NOT NULL,
  total numeric NOT NULL DEFAULT 0,
  method text NOT NULL DEFAULT 'Cash',
  sale_date date NOT NULL DEFAULT CURRENT_DATE,
  recorded_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shop_sales_student_id_idx ON public.shop_sales (student_id);
CREATE INDEX shop_sales_date_idx ON public.shop_sales (sale_date DESC, created_at DESC);
GRANT SELECT, INSERT ON public.shop_sales TO authenticated;
GRANT ALL ON public.shop_sales TO service_role;
ALTER TABLE public.shop_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "finance read shop sales" ON public.shop_sales FOR SELECT TO authenticated
  USING ((select public.is_finance()));
CREATE POLICY "finance record shop sales" ON public.shop_sales FOR INSERT TO authenticated
  WITH CHECK ((select public.is_finance()));

CREATE OR REPLACE FUNCTION public.prepare_shop_sale() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE item jsonb; clean jsonb := '[]'::jsonb; total_due numeric := 0; q numeric; p numeric; n text;
BEGIN
  NEW.buyer_name := btrim(coalesce(NEW.buyer_name, ''));
  IF NEW.buyer_name = '' OR length(NEW.buyer_name) > 120 THEN RAISE EXCEPTION 'Enter the buyer''s name'; END IF;
  IF NEW.sale_date IS NULL OR NEW.sale_date > CURRENT_DATE OR NEW.method NOT IN ('Cash','Mobile Money','Bank transfer') THEN
    RAISE EXCEPTION 'Choose a valid date and payment method';
  END IF;
  IF NEW.items IS NULL OR jsonb_typeof(NEW.items) <> 'array' OR jsonb_array_length(NEW.items) = 0 OR jsonb_array_length(NEW.items) > 50 THEN
    RAISE EXCEPTION 'Add at least one item to the sale';
  END IF;
  FOR item IN SELECT * FROM jsonb_array_elements(NEW.items) LOOP
    n := btrim(coalesce(item->>'name', ''));
    IF jsonb_typeof(item->'quantity') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'unit_price') IS DISTINCT FROM 'number' THEN
      RAISE EXCEPTION 'Each item needs a name, a whole quantity and a price';
    END IF;
    q := (item->>'quantity')::numeric; p := (item->>'unit_price')::numeric;
    IF n = '' OR length(n) > 120 OR q <= 0 OR q <> trunc(q) OR q > 10000 OR p <= 0 OR p <> round(p, 2) THEN
      RAISE EXCEPTION 'Each item needs a name, a whole quantity and a price';
    END IF;
    clean := clean || jsonb_build_array(jsonb_build_object('name', n, 'quantity', q, 'unit_price', p));
    total_due := total_due + q * p;
  END LOOP;
  NEW.items := clean;
  NEW.total := total_due;
  NEW.recorded_by := coalesce(auth.uid(), NEW.recorded_by);
  NEW.created_at := now();
  NEW.receipt_no := 'HGA-S-' || to_char(CURRENT_DATE, 'YYYY') || '-' || nextval('public.receipt_seq');
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.prepare_shop_sale() FROM public, anon, authenticated;
CREATE TRIGGER shop_sales_prepare BEFORE INSERT ON public.shop_sales
  FOR EACH ROW EXECUTE FUNCTION public.prepare_shop_sale();