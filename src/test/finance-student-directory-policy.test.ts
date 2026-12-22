import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "drizzle/migrations/0021_finance_student_name_class_directory.sql",
  "utf8",
).replace(/\s+/g, " ");

describe("finance student directory privacy", () => {
  it("gives finance staff student names and classes without family or medical details", () => {
    expect(migration).toContain("RETURNS TABLE (id uuid, full_name text, class_name text)");
    expect(migration).toContain("WHERE public.is_finance()");
    expect(migration).toContain('DROP POLICY "accountant read students" ON public.students;');
    expect(migration).not.toContain("SELECT s.*");
  });
});
