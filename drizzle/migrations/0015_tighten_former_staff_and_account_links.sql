-- Former teachers lose access to their old assignments
ALTER POLICY "own or leaders read assignments" ON public.teacher_assignments
  USING (
    (teacher_id = auth.uid() AND public.has_role(auth.uid(), 'teacher'::public.app_role))
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'head_teacher'::public.app_role)
  );

-- Former staff can no longer change or delete marks they entered
ALTER POLICY "owner or admin edit marks" ON public.marks
  USING (
    (teacher_id = auth.uid() AND public.is_staff(auth.uid()))
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

ALTER POLICY "owner or admin delete marks" ON public.marks
  USING (
    (teacher_id = auth.uid() AND public.is_staff(auth.uid()))
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

-- Account links on student records: administrators only, on insert as well as update,
-- and never the caller's own account.
CREATE OR REPLACE FUNCTION public.protect_student_links()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  old_student uuid := NULL;
  old_guardian uuid := NULL;
BEGIN
  IF auth.uid() IS NULL OR auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    old_student := OLD.student_user_id;
    old_guardian := OLD.guardian_user_id;
  END IF;
  IF NEW.student_user_id IS DISTINCT FROM old_student OR NEW.guardian_user_id IS DISTINCT FROM old_guardian THEN
    IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
      RAISE EXCEPTION 'Only administrators can change linked student or parent accounts';
    END IF;
    IF (NEW.student_user_id IS DISTINCT FROM old_student AND auth.uid() IN (NEW.student_user_id, old_student))
       OR (NEW.guardian_user_id IS DISTINCT FROM old_guardian AND auth.uid() IN (NEW.guardian_user_id, old_guardian)) THEN
      RAISE EXCEPTION 'You cannot link or unlink your own account on a student record. Ask another administrator.';
    END IF;
  END IF;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS protect_student_links ON public.students;
CREATE TRIGGER protect_student_links BEFORE INSERT OR UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.protect_student_links();

-- An administrator linked to a student cannot reduce, move or delete that student's charges
CREATE OR REPLACE FUNCTION public.protect_own_charges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND auth.role() IS DISTINCT FROM 'service_role'
     AND (TG_OP = 'DELETE' OR NEW.amount < OLD.amount OR NEW.student_id IS DISTINCT FROM OLD.student_id)
     AND EXISTS (
       SELECT 1 FROM public.students s
       WHERE s.id = OLD.student_id
         AND (s.student_user_id = auth.uid() OR s.guardian_user_id = auth.uid())
     ) THEN
    RAISE EXCEPTION 'You cannot reduce or remove charges for a student linked to your own account. Ask another administrator.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $function$;

REVOKE EXECUTE ON FUNCTION public.protect_own_charges() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_own_charges ON public.fees;
CREATE TRIGGER protect_own_charges BEFORE UPDATE OR DELETE ON public.fees
  FOR EACH ROW EXECUTE FUNCTION public.protect_own_charges();