CREATE OR REPLACE FUNCTION public.list_finance_students()
RETURNS TABLE (id uuid, full_name text, class_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.full_name, s.class_name
  FROM public.students AS s
  WHERE public.is_finance()
  ORDER BY s.full_name, s.id
$$;

REVOKE EXECUTE ON FUNCTION public.list_finance_students() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_finance_students() TO authenticated, service_role;

COMMENT ON FUNCTION public.list_finance_students() IS 'Finance-only directory: student id, name and class for charges and shop sales, without family or medical details.';

DROP POLICY "accountant read students" ON public.students;