CREATE OR REPLACE FUNCTION public.role_of(_user_id uuid, _role app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE EXECUTE ON FUNCTION public.role_of(uuid, app_role) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.role_of(uuid, app_role) TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT (_user_id = auth.uid() OR auth.role() = 'service_role') AND public.role_of(_user_id, _role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_staff(_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT (_uid = auth.uid() OR auth.role() = 'service_role') AND (public.role_of(_uid,'admin') OR public.role_of(_uid,'head_teacher') OR public.role_of(_uid,'teacher')) $$;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_manage_teacher(_target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT public.role_of(auth.uid(), 'head_teacher') AND _target <> auth.uid() AND NOT public.role_of(_target, 'admin') AND NOT public.role_of(_target, 'head_teacher') $$;

CREATE OR REPLACE FUNCTION public.protect_student_links() RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$ BEGIN
  IF (NEW.guardian_user_id IS DISTINCT FROM OLD.guardian_user_id OR NEW.student_user_id IS DISTINCT FROM OLD.student_user_id)
     AND auth.role() <> 'service_role' AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only administrators can change linked student or parent accounts';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_student_links ON public.students;
CREATE TRIGGER protect_student_links BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.protect_student_links();