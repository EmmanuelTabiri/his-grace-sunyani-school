import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useSchoolSettings } from "./SchoolSettings";
import { supabase } from "@/integrations/supabase/client";
import { academicPeriod, resultState } from "@/lib/class-records";
import { SCHOOL_TERMS } from "@/lib/school-settings";
import type { Tables } from "@/integrations/supabase/types";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowRight } from "lucide-react";
const field = "w-full rounded-md border p-2";
type Mark = Tables<"marks">;
type Student = Tables<"students">;
export function Status({ mark }: { mark: Mark }) {
  const state = resultState(mark);
  return (
    <span
      className={
        "portal-badge " +
        (state === "Published" || state === "Approved"
          ? "portal-badge-green"
          : state === "Submitted"
            ? "portal-badge-blue"
            : "portal-badge-gold")
      }
    >
      {state}
    </span>
  );
}
export function AssessmentEntry({
  students,
  marks,
  userId,
}: {
  students: Student[];
  marks: Mark[];
  userId: string;
}) {
  const qc = useQueryClient();
  const { data: settings, isError } = useSchoolSettings();
  const [selected, select] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, working] = useState(false);
  const [last, setLast] = useState("");
  const active = students.filter((s) => s.active);
  const classes = [...new Set(active.map((s) => s.class_name))].sort();
  const rows = active.filter((s) => s.class_name === selected);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settings || busy) return;
    const form = e.currentTarget,
      values = new FormData(form);
    const subject = String(values.get("subject")).trim();
    const assessment = String(values.get("assessment")).trim();
    const term = academicPeriod(settings.academic_year, String(values.get("term")));
    const max = Number(values.get("max"));
    if (!assessment || !subject)
      return void toast.error("Enter a subject and an assessment title.");
    const batch = rows.flatMap((s) => {
      const raw = values.get(s.id);
      if (raw === null || raw === "") return [];
      return [
        {
          student_id: s.id,
          term,
          subject,
          assessment,
          max_score: max,
          score: Number(raw),
          comment: String(values.get("comment-" + s.id) || "").trim() || null,
          teacher_id: userId,
          published: false,
        },
      ];
    });
    if (!batch.length) return void toast.error("Enter at least one score.");
    if (batch.some((row) => row.score > max || row.score < 0))
      return void toast.error("Check the scores against the maximum.");
    const existing = marks.filter(
      (m) =>
        m.term === term &&
        m.assessment.toLowerCase() === assessment.toLowerCase() &&
        m.subject.toLowerCase() === subject.toLowerCase(),
    );
    if (batch.some((r) => existing.some((m) => m.student_id === r.student_id)))
      return void toast.error(
        "A pupil already has this assessment. Edit the existing mark or use a distinct title.",
      );
    const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    working(true);
    try {
      const { error } = await supabase.from("marks").insert(
        batch.map((row) => ({
          ...row,
          review_status: action === "submit" ? "submitted" : "draft",
        })),
      );
      if (error) throw error;
      const msg =
        String(batch.length) +
        " " +
        (batch.length === 1 ? "mark" : "marks") +
        (action === "submit" ? " submitted for review" : " saved as draft");
      setLast(msg);
      toast.success(msg);
      setDirty(false);
      form.querySelectorAll<HTMLInputElement>("[data-entry]").forEach((x) => {
        x.value = "";
      });
      await qc.invalidateQueries({ queryKey: ["marks"] });
    } catch {
      toast.error("Could not confirm the save. Check the recorded marks before retrying.");
    } finally {
      working(false);
    }
  }
  return (
    <section className="portal-panel">
      <div className="portal-panel-head">
        <h2>Class assessment</h2>
        <Link to="/portal" search={{ s: "review" }}>
          Results review <ArrowRight size={16} />
        </Link>
      </div>
      {isError ? (
        <p className="portal-empty">Check the school year in Settings before entering marks.</p>
      ) : !settings ? (
        <p className="portal-empty">Loading term…</p>
      ) : (
        <form
          className="portal-panel-body space-y-5"
          onSubmit={save}
          onInput={(e) => {
            setLast("");
            if ((e.target as HTMLElement).hasAttribute("data-entry")) setDirty(true);
          }}
        >
          <fieldset disabled={busy} className="portal-form-grid assessment-fields">
            <label className="portal-field">
              <span>Class</span>
              <select
                aria-label="Class"
                className={field}
                disabled={busy}
                value={selected}
                onChange={(e) => {
                  if (!dirty || !rows.length || confirm("Switch class and clear unsaved scores?")) {
                    select(e.target.value);
                    setDirty(false);
                  }
                }}
                required
              >
                <option value="">Choose a class</option>
                {classes.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="portal-field">
              <span>Term · {settings.academic_year}</span>
              <select name="term" className={field} defaultValue={settings.current_term}>
                {SCHOOL_TERMS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="portal-field">
              <span>Subject</span>
              <input
                name="subject"
                required
                placeholder="Mathematics"
                className={field}
                list="existing-subjects"
              />
              <datalist id="existing-subjects">
                {[...new Set(marks.map((m) => m.subject))].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </datalist>
            </label>
            <label className="portal-field">
              <span>Assessment title</span>
              <input
                name="assessment"
                required
                placeholder="Test 2 · Fractions"
                maxLength={100}
                className={field}
              />
            </label>
            <label className="portal-field">
              <span>Maximum score</span>
              <input
                name="max"
                type="number"
                min="1"
                step=".01"
                max="9999.99"
                defaultValue={100}
                required
                className={field}
              />
            </label>
          </fieldset>
          {rows.length > 0 && (
            <>
              <p>Enter scores for the pupils assessed. Leave a score blank to skip that pupil.</p>
              <div>
                {rows.map((s) => (
                  <div className="mark-entry" key={s.id}>
                    <b>{s.full_name}</b>
                    <input
                      disabled={busy}
                      data-entry
                      data-score
                      type="number"
                      step=".01"
                      min="0"
                      inputMode="decimal"
                      aria-label={"Score for " + s.full_name}
                      className={field}
                      placeholder="Score"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const inputs = Array.from(
                            e.currentTarget.form!.querySelectorAll<HTMLInputElement>(
                              "[data-score]",
                            ),
                          );
                          inputs[inputs.indexOf(e.currentTarget) + 1]?.focus();
                        }
                      }}
                      name={s.id}
                    />
                    <input
                      disabled={busy}
                      data-entry
                      className={field}
                      placeholder="Feedback (optional)"
                      aria-label={"Feedback for " + s.full_name}
                      name={"comment-" + s.id}
                    />
                  </div>
                ))}
              </div>
              <div className="portal-form-actions assessment-actions">
                <button className="portal-btn" type="submit" value="draft" disabled={busy}>
                  Save draft
                </button>
                <button type="submit" value="submit" className="btn-primary" disabled={busy}>
                  {busy ? "Saving…" : "Submit for review"}
                </button>
              </div>
            </>
          )}
          {last && <p role="status">{last}</p>}
        </form>
      )}
    </section>
  );
}
export function EditMark({ mark, close }: { mark: Mark; close: () => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    setBusy(true);
    const { error, data } = await supabase
      .from("marks")
      .update({
        score: Number(values.get("score")),
        comment: String(values.get("comment")).trim() || null,
      })
      .eq("id", mark.id)
      .eq("teacher_id", mark.teacher_id)
      .select("id")
      .single();
    setBusy(false);
    if (error || !data) {
      toast.error("Could not update this mark. Refresh and try again.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["marks"] });
    toast.success("Mark updated");
    close();
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) close();
      }}
    >
      <DialogContent className="portal-app portal-dialog">
        <DialogTitle>Edit {mark.assessment}</DialogTitle>
        <DialogDescription>
          Changing a score or comment returns the result to draft for a fresh review.
        </DialogDescription>
        <form onSubmit={save} className="space-y-4">
          <label className="portal-field">
            <span>Score out of {mark.max_score}</span>
            <input
              className={field}
              type="number"
              min="0"
              max={mark.max_score}
              step=".01"
              required
              name="score"
              defaultValue={mark.score}
            />
          </label>
          <label className="portal-field">
            <span>Feedback</span>
            <textarea rows={3} className={field} defaultValue={mark.comment ?? ""} name="comment" />
          </label>
          <button className="btn-primary" disabled={busy}>
            Save changes
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
