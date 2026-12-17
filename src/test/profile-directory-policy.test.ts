import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "drizzle/migrations/0014_restrict_profile_directory_to_leaders.sql",
  "utf8",
).replace(/\s+/g, " ").trim();

describe("profile directory privacy migration", () => {
  it("limits the formerly teacher-wide read policy to self or administrator", () => {
    expect(migration).toBe(
      'ALTER POLICY "own or admin read profiles" ON public.profiles USING (id = auth.uid() OR public.has_role(auth.uid(), \'admin\'::public.app_role));',
    );
  });
});