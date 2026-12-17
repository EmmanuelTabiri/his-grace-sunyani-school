import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  "drizzle/migrations/0015_tighten_former_staff_and_account_links.sql",
  "utf8",
).replace(/\s+/g, " ");

describe("former staff and account link rules", () => {
  it("shows a teacher their assignments only while they hold the teacher role", () => {
    expect(sql).toContain("(teacher_id = auth.uid() AND public.has_role(auth.uid(), 'teacher'::public.app_role))");
  });

  it("lets a mark's author change or delete it only while they are staff", () => {
    expect(sql.split("(teacher_id = auth.uid() AND public.is_staff(auth.uid()))").length - 1).toBe(2);
  });

  it("checks account links when a student is added as well as edited", () => {
    expect(sql).toContain("CREATE TRIGGER protect_student_links BEFORE INSERT OR UPDATE ON public.students");
    expect(sql).toContain("You cannot link or unlink your own account on a student record");
  });

  it("stops an administrator reducing or deleting charges for a student linked to them", () => {
    expect(sql).toContain("CREATE TRIGGER protect_own_charges BEFORE UPDATE OR DELETE ON public.fees");
    expect(sql).toContain("NEW.amount < OLD.amount");
  });
});
