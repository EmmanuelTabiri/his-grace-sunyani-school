import { AssessmentEntry, EditMark, Status } from "./MarkEntry";
import { useSchoolSettings } from "./SchoolSettings";
import { academicPeriod, resultState, periodChoices } from "@/lib/class-records";
import type { Tables } from "@/integrations/supabase/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dueStatus } from "@/lib/due";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const field = "w-full rounded-xl border bg-background px-3 py-2";

function Card({
  title,
  subtitle,
  children,
  bodyClass = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  bodyClass?: string;
}) {
  return (
    <section className="portal-panel">
      <div className="portal-panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      <div className={`portal-panel-body ${bodyClass}`}>{children}</div>
    </section>
  );
}
function FormField({
  label,
  full = false,
  children,
}: {
  label: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`portal-field ${full ? "portal-field-full" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}
function Badge({ on, yes, no }: { on: boolean; yes: string; no: string }) {
  return (
    <span className={`portal-badge ${on ? "portal-badge-blue" : "portal-badge-gold"}`}>
      {on ? yes : no}
    </span>
  );
}

function useData() {
  const students = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const r = await supabase.from("students").select("*").order("full_name");
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
  const marks = useQuery({
    queryKey: ["marks"],
    queryFn: async () => {
      const r = await supabase
        .from("marks")
        .select("*, students(full_name, class_name)")
        .order("created_at", { ascending: false });
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
  const homework = useQuery({
    queryKey: ["homework"],
    queryFn: async () => {
      const r = await supabase.from("homework").select("*").order("due_date");
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
  const news = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const r = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
  const diary = useQuery({
    queryKey: ["diary"],
    queryFn: async () => {
      const r = await supabase
        .from("diary_entries")
        .select("*")
        .order("entry_date", { ascending: false });
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
  return {
    failed: students.isError || marks.isError || homework.isError || news.isError || diary.isError,
    students: students.data ?? [],
    marks: marks.data ?? [],
    homework: homework.data ?? [],
    news: news.data ?? [],
    diary: diary.data ?? [],
  };
}

export function StaffTools({ userId, show }: { userId: string; show: string }) {
  const qc = useQueryClient();
  const { students, marks, homework, news, diary, failed } = useData();
  const classes = [...new Set(students.map((s) => s.class_name).filter(Boolean))].sort();
  const hasEditableMarks = marks.some((mark) => mark.teacher_id === userId);
  const [editingMark, setEditingMark] = useState<Tables<"marks"> | null>(null);
  const [editingNews, setEditingNews] = useState<News | null>(null);
  const [savingNews, setSavingNews] = useState(false);
  const refresh = () => qc.invalidateQueries();
  const done = (error: { message: string } | null, msg: string, form?: HTMLFormElement) => {
    if (error)
      toast.error(
        error.message.includes("marks_score_range")
          ? "Score must be between 0 and the maximum score."
          : error.message,
      );
    else {
      toast.success(msg);
      form?.reset();
      refresh();
    }
  };

  async function addHomework(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get("file") as File | null;
    let attachment_path: string | null = null,
      attachment_name: string | null = null;
    if (file && file.size > 0) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Attachment must be 10 MB or smaller.");
        return;
      }
      attachment_path = `${userId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      attachment_name = file.name;
      const up = await supabase.storage.from("homework").upload(attachment_path, file);
      if (up.error) {
        toast.error(up.error.message);
        return;
      }
    }
    const { error } = await supabase.from("homework").insert({
      title: String(f.get("title")),
      instructions: String(f.get("instructions")),
      subject: String(f.get("subject")),
      class_name: String(f.get("class")),
      due_date: String(f.get("due")),
      published: f.get("publish") === "on",
      teacher_id: userId,
      attachment_path,
      attachment_name,
    });
    done(error, "Homework saved", form);
  }
  async function addNews(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const { error } = await supabase.from("announcements").insert({
      title: String(f.get("title")),
      body: String(f.get("body")),
      class_name: String(f.get("class") || "").startsWith("student:")
        ? null
        : (f.get("class") as string) || null,
      target_student_id: String(f.get("class") || "").startsWith("student:")
        ? String(f.get("class")).slice(8)
        : null,
      author_id: userId,
    });
    done(error, "Announcement posted", form);
  }
  async function saveNews(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingNews || editingNews.author_id !== userId || savingNews) return;
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title") || "").trim();
    const body = String(f.get("body") || "").trim();
    if (!title || !body) {
      toast.error("Enter a title and message.");
      return;
    }
    setSavingNews(true);
    try {
      const { data, error } = await supabase
        .from("announcements")
        .update({ title, body })
        .eq("id", editingNews.id)
        .eq("author_id", userId)
        .select("id")
        .single();
      if (error || !data) {
        toast.error("Could not save the announcement. Check your access and try again.");
        return;
      }
      await qc.invalidateQueries({ queryKey: ["announcements"] });
      setEditingNews(null);
      toast.success("Announcement updated");
    } catch {
      toast.error("Could not save the announcement. Please try again.");
    } finally {
      setSavingNews(false);
    }
  }
  async function addDiary(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const { error } = await supabase.from("diary_entries").upsert(
      {
        class_name: String(f.get("class")),
        entry_date: String(f.get("date")),
        topics: String(f.get("topics")),
        teacher_id: userId,
      },
      { onConflict: "class_name,entry_date,teacher_id" },
    );
    done(error, "Diary entry saved", form);
  }
  async function togglePublish(table: "marks" | "homework", id: string, published: boolean) {
    const { error } = await supabase.from(table).update({ published: !published }).eq("id", id);
    done(error, published ? "Moved back to draft" : "Published");
  }

  async function remove(
    table: "marks" | "homework" | "announcements" | "diary_entries",
    id: string,
  ) {
    if (!confirm("Delete this item? This cannot be undone.")) return;
    if (table === "homework") {
      const p = homework.find((h) => h.id === id)?.attachment_path;
      if (p) await supabase.storage.from("homework").remove([p]);
    }
    const { error } = await supabase.from(table).delete().eq("id", id);
    done(error, "Deleted");
  }

  if (failed && ["marks", "diary", "homework", "announcements"].includes(show))
    return (
      <p role="alert" className="portal-notice">
        Some classroom records could not be loaded.{" "}
        <button className="underline" onClick={() => refresh()}>
          Retry
        </button>
      </p>
    );
  return (
    <>
      {show === "diary" && (
        <>
          <Card
            title="Daily class diary"
            subtitle="Saving another entry for the same class and day updates that entry."
          >
            <form onSubmit={addDiary} className="portal-form-grid">
              <FormField label="Class">
                <select name="class" required className={field}>
                  <option value="">Choose class</option>
                  {classes.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Date">
                <input
                  name="date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className={field}
                />
              </FormField>
              <FormField label="Topics studied today" full>
                <textarea
                  name="topics"
                  required
                  rows={3}
                  placeholder="e.g. Mathematics: fractions; English: comprehension…"
                  className={field}
                />
              </FormField>
              <div className="portal-form-actions portal-field-full">
                <button className="btn-primary">Save diary entry</button>
              </div>
            </form>
          </Card>
          <Card title="Recent diary entries" subtitle="Daily notes for your classes">
            {diary.length === 0 ? (
              <p className="portal-empty">No diary entries yet. Add a class summary above.</p>
            ) : (
              <ul className="space-y-2">
                {diary.map((d) => (
                  <li
                    key={d.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-xl border p-3"
                  >
                    <div>
                      <p className="font-bold">
                        {d.class_name}{" "}
                        <span className="font-normal text-muted-foreground">· {d.entry_date}</span>
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm">{d.topics}</p>
                    </div>
                    {d.teacher_id === userId && (
                      <button
                        onClick={() => remove("diary_entries", d.id)}
                        className="portal-text-link text-destructive"
                      >
                        Delete
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
      {show === "marks" && (
        <>
          <AssessmentEntry students={students} marks={marks} userId={userId} />
          {editingMark && <EditMark mark={editingMark} close={() => setEditingMark(null)} />}

          <Card
            title="Recorded marks"
            subtitle="Review scores, feedback and publication status."
            bodyClass="panel-flush"
          >
            {marks.length === 0 ? (
              <p className="portal-empty">No marks recorded yet.</p>
            ) : (
              <div className="portal-table-wrap record-list mark-list">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Subject</th>
                      <th>Assessment</th>
                      <th>Term</th>
                      <th>Score</th>
                      <th>Status</th>
                      {hasEditableMarks && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {marks.map((m) => (
                      <tr key={m.id}>
                        <td data-label="Student" data-primary="">
                          <b>{m.students?.full_name}</b>
                        </td>
                        <td data-label="Subject">{m.subject}</td>
                        <td data-label="Assessment">{m.assessment}</td>
                        <td data-label="Term">{m.term}</td>
                        <td data-label="Score">
                          {Number(m.score)}/{Number(m.max_score)}
                        </td>
                        <td data-label="Status" data-badge="">
                          <Status mark={m} />
                        </td>
                        {hasEditableMarks && (
                          <td
                            data-label="Actions"
                            data-actions=""
                            className="space-x-3 whitespace-nowrap text-right"
                          >
                            {m.teacher_id === userId && (
                              <>
                                <button
                                  onClick={() => setEditingMark(m)}
                                  className="portal-text-link"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => remove("marks", m.id)}
                                  className="portal-text-link text-destructive"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <div className="portal-notice">
            Published marks are visible to the relevant student and linked parent account. School
            leaders approve and publish results under Results review.
          </div>
        </>
      )}

      {show === "homework" && (
        <>
          <Card
            title="Create homework"
            subtitle="Students and linked parents can see published homework."
          >
            <form onSubmit={addHomework} className="portal-form-grid">
              <FormField label="Title">
                <input name="title" required placeholder="Homework title" className={field} />
              </FormField>
              <FormField label="Subject">
                <input name="subject" required placeholder="Subject" className={field} />
              </FormField>
              <FormField label="Class">
                <select name="class" required className={field}>
                  <option value="">Choose class</option>
                  {classes.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Due date">
                <input name="due" type="date" required className={field} />
              </FormField>
              <FormField label="Instructions" full>
                <textarea
                  name="instructions"
                  required
                  rows={3}
                  placeholder="Explain what students should do…"
                  className={field}
                />
              </FormField>
              <FormField label="Attachment (optional, max 10 MB)">
                <input name="file" type="file" className={field} />
              </FormField>
              <label className="portal-checkline self-end">
                <input type="checkbox" name="publish" defaultChecked />
                Publish now
              </label>
              <div className="portal-form-actions portal-field-full">
                <button className="portal-btn" type="reset">
                  Clear
                </button>
                <button className="btn-primary">Save homework</button>
              </div>
            </form>
          </Card>
          <Card title="Recent homework" subtitle="Newly created assignments">
            {homework.length === 0 ? (
              <p className="portal-empty">
                No homework entries yet. Use the form above to add one.
              </p>
            ) : (
              <ul className="space-y-2">
                {homework.map((h) => (
                  <li
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
                  >
                    <div>
                      <p className="font-bold">
                        {h.title}{" "}
                        <span className="font-normal text-muted-foreground">
                          · {h.subject} · {h.class_name}
                        </span>
                      </p>
                      <p className="text-sm text-muted-foreground">Due {h.due_date}</p>
                      <Attachment path={h.attachment_path} name={h.attachment_name} />
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <Badge on={h.published} yes="Published" no="Draft" />
                      {h.teacher_id === userId && (
                        <>
                          <button
                            onClick={() => togglePublish("homework", h.id, h.published)}
                            className="portal-text-link"
                          >
                            {h.published ? "Unpublish" : "Publish"}
                          </button>
                          <button
                            onClick={() => remove("homework", h.id)}
                            className="portal-text-link text-destructive"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {show === "announcements" && (
        <>
          <Card
            title="Post announcement"
            subtitle="Choose an audience and share a concise message."
          >
            <form onSubmit={addNews} className="portal-form-grid mb-5">
              <FormField label="Title" full>
                <input name="title" required placeholder="Announcement title" className={field} />
              </FormField>
              <FormField label="Audience" full>
                <select name="class" className={field}>
                  <option value="">Whole school</option>
                  {classes.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                  {students.map((s) => (
                    <option key={s.id} value={"student:" + s.id}>
                      {s.full_name} · family
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Message" full>
                <textarea
                  name="body"
                  required
                  rows={3}
                  placeholder="Write your announcement…"
                  className={field}
                />
              </FormField>
              <div className="portal-form-actions portal-field-full">
                <button className="btn-primary">Post announcement</button>
              </div>
            </form>
            <NewsList
              items={news}
              onDelete={(id) => remove("announcements", id)}
              onEdit={setEditingNews}
              userId={userId}
            />
          </Card>
          <Dialog
            open={Boolean(editingNews)}
            onOpenChange={(open) => {
              if (!open && !savingNews) setEditingNews(null);
            }}
          >
            <DialogContent className="portal-app portal-dialog">
              <DialogHeader>
                <DialogTitle>Edit announcement</DialogTitle>
                <DialogDescription>
                  Update your title and message. The audience and original posting date stay
                  unchanged.
                </DialogDescription>
              </DialogHeader>
              {editingNews && (
                <form key={editingNews.id} onSubmit={saveNews} className="portal-form-grid">
                  <FormField label="Title" full>
                    <input
                      name="title"
                      required
                      defaultValue={editingNews.title}
                      className={field}
                    />
                  </FormField>
                  <FormField label="Message" full>
                    <textarea
                      name="body"
                      required
                      rows={5}
                      defaultValue={editingNews.body}
                      className={field}
                    />
                  </FormField>
                  <div className="portal-form-actions portal-field-full">
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={savingNews}
                      onClick={() => setEditingNews(null)}
                    >
                      Cancel
                    </button>
                    <button className="btn-primary" disabled={savingNews}>
                      {savingNews ? "Saving…" : "Save changes"}
                    </button>
                  </div>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </>
      )}
    </>
  );
}

function Attachment({ path, name }: { path: string | null; name: string | null }) {
  if (!path) return null;
  async function open() {
    if (!path) return;
    const w = window.open("", "_blank");
    // Download with the signed-in session so access is checked on every open; no shareable link is issued.
    const { data, error } = await supabase.storage.from("homework").download(path);
    if (error || !data) {
      w?.close();
      toast.error("Could not open the attachment.");
      return;
    }
    const url = URL.createObjectURL(data);
    if (w) w.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  return (
    <button type="button" onClick={open} className="mt-1 text-sm font-bold text-primary underline">
      📎 {name ?? "Attachment"}
    </button>
  );
}

export function MyClasses({ userId, show }: { userId: string; show: string }) {
  const { students, homework, news } = useData();
  const { data: assigned = [] } = useQuery({
    queryKey: ["assignments", userId],
    queryFn: async () => {
      const r = await supabase
        .from("teacher_assignments")
        .select("*")
        .eq("teacher_id", userId)
        .order("class_name");
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
  const byClass = assigned.reduce<Record<string, string[]>>((acc, a) => {
    (acc[a.class_name] ??= []).push(a.subject);
    return acc;
  }, {});
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = homework
    .filter((h) => h.due_date >= today && (!assigned.length || byClass[h.class_name]))
    .slice(0, 8);
  return (
    <>
      {(show === "classes" || show === "overview") && (
        <>
          <Card title="My classes & subjects">
            {assigned.length === 0 ? (
              <p className="text-muted-foreground">
                No classes assigned to you yet. The administrator or head teacher assigns them.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {Object.entries(byClass).map(([c, subs]) => {
                  const list = students.filter((s) => s.class_name === c && s.active);
                  return (
                    <details key={c} className="rounded-xl border p-4">
                      <summary className="cursor-pointer font-bold">
                        {c}{" "}
                        <span className="font-normal text-muted-foreground">
                          · {subs.join(", ")} · {list.length} students
                        </span>
                      </summary>
                      <ul className="mt-2 columns-2 text-sm">
                        {list.map((s) => (
                          <li key={s.id}>{s.full_name}</li>
                        ))}
                      </ul>
                    </details>
                  );
                })}
              </div>
            )}
          </Card>
        </>
      )}
      <div className="grid gap-8 lg:grid-cols-2">
        {show === "overview" && (
          <>
            <Card title="Upcoming deadlines">
              {upcoming.length === 0 ? (
                <p className="text-muted-foreground">No homework due soon.</p>
              ) : (
                <ul className="space-y-2">
                  {upcoming.map((h) => (
                    <li
                      key={h.id}
                      className="flex justify-between gap-2 rounded-xl border p-3 text-sm"
                    >
                      <span>
                        <b>{h.title}</b> · {h.subject} · {h.class_name}
                      </span>
                      <span className="whitespace-nowrap font-semibold text-primary">
                        Due {h.due_date}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Latest announcements">
              <NewsList items={news.slice(0, 5)} />
            </Card>
          </>
        )}
      </div>
    </>
  );
}

type News = {
  id: string;
  title: string;
  body: string;
  class_name: string | null;
  created_at: string;
  author_id: string;
  target_student_id?: string | null;
};
function NewsList({
  items,
  onDelete,
  onEdit,
  userId,
}: {
  items: News[];
  onDelete?: (id: string) => void;
  onEdit?: (news: News) => void;
  userId?: string;
}) {
  if (items.length === 0) return <p className="text-muted-foreground">No announcements yet.</p>;
  return (
    <ul className="space-y-2">
      {items.map((n) => (
        <li key={n.id} className="rounded-xl border p-4">
          <div className="flex justify-between gap-2">
            <p className="font-bold">{n.title}</p>
            {n.author_id === userId && (
              <div className="news-actions">
                {onEdit && (
                  <button onClick={() => onEdit(n)} className="text-sm font-bold">
                    Edit
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={() => onDelete(n.id)}
                    className="text-sm font-bold text-destructive"
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {new Date(n.created_at).toLocaleDateString()} · {n.class_name ?? "Whole school"}
          </p>
          <p className="mt-1 text-sm">{n.body}</p>
        </li>
      ))}
    </ul>
  );
}

export function FamilyLearning({
  show,
  student,
}: {
  show: string;
  student: { id: string; class_name: string } | null;
}) {
  const all = useData();
  if (all.failed)
    return (
      <p role="alert" className="portal-notice">
        Some schoolwork could not be loaded. Please reload this page.
      </p>
    );
  const marks = all.marks.filter((m) => !student || m.student_id === student.id);
  const homework = all.homework
    .filter((h) => !student || h.class_name === student.class_name)
    .filter((h) => show !== "overview" || dueStatus(h.due_date).tone !== "overdue")
    .slice(0, show === "overview" ? 5 : undefined);
  const news = all.news
    .filter(
      (n) =>
        !student ||
        (n.target_student_id
          ? n.target_student_id === student.id
          : !n.class_name || n.class_name === student.class_name),
    )
    .slice(0, show === "overview" ? 3 : undefined);
  const diary = all.diary.filter((d) => !student || d.class_name === student.class_name);
  return (
    <>
      {show === "diary" && (
        <>
          <Card title="Daily class diary">
            {diary.length === 0 ? (
              <p className="text-muted-foreground">No diary entries yet.</p>
            ) : (
              <ul className="space-y-2">
                {diary.map((d) => (
                  <li key={d.id} className="rounded-xl border p-4">
                    <p className="font-bold">
                      {d.class_name}{" "}
                      <span className="font-normal text-muted-foreground">
                        ·{" "}
                        {new Date(d.entry_date + "T00:00:00").toLocaleDateString(undefined, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm">{d.topics}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {(show === "homework" || show === "overview") && (
        <>
          <Card title="Homework">
            {homework.length > 0 && (
              <p className="mb-3 text-sm">
                <span className="portal-badge portal-badge-gold">
                  {homework.filter((h) => dueStatus(h.due_date).tone === "soon").length} due in the
                  next 3 days
                </span>
              </p>
            )}
            {homework.length === 0 ? (
              <p className="text-muted-foreground">No homework right now.</p>
            ) : (
              <ul className="space-y-2">
                {[...homework]
                  .sort((a, b) => {
                    const r = (t: string) => (t === "soon" ? 0 : t === "later" ? 1 : 2);
                    return (
                      r(dueStatus(a.due_date).tone) - r(dueStatus(b.due_date).tone) ||
                      a.due_date.localeCompare(b.due_date)
                    );
                  })
                  .map((h) => {
                    const d = dueStatus(h.due_date);
                    return (
                      <li
                        key={h.id}
                        className={
                          d.tone === "soon"
                            ? "rounded-xl border-2 border-secondary p-4"
                            : d.tone === "overdue"
                              ? "rounded-xl border p-4 opacity-70"
                              : "rounded-xl border p-4"
                        }
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-bold">
                            {h.title}{" "}
                            <span className="font-normal text-muted-foreground">
                              · {h.subject} · {h.class_name}
                            </span>
                          </p>
                          <span
                            className={`portal-badge ${d.tone === "soon" ? "portal-badge-gold" : d.tone === "overdue" ? "portal-badge-red" : "portal-badge-gray"}`}
                          >
                            {d.label}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-primary">Due {h.due_date}</p>
                        <p className="mt-1 whitespace-pre-line text-sm">{h.instructions}</p>
                        <Attachment path={h.attachment_path} name={h.attachment_name} />
                      </li>
                    );
                  })}
              </ul>
            )}
          </Card>
        </>
      )}
      {(show === "announcements" || show === "overview") && (
        <>
          <Card title="Announcements">
            <NewsList items={news} />
          </Card>
        </>
      )}
      {(show === "results" || show === "overview") && (
        <>
          <Card title="Marks & feedback">
            <p className="mb-3 text-sm text-muted-foreground">
              Only marks your teachers have published appear here. Drafts stay hidden until they are
              final.
            </p>
            {marks.length === 0 ? (
              <p className="text-muted-foreground">No marks published yet.</p>
            ) : (
              <div className="portal-table-wrap record-list published-list">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      <th className="py-2">Student</th>
                      <th>Term</th>
                      <th>Subject</th>
                      <th>Assessment</th>
                      <th>Score</th>
                      <th>Feedback</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...marks]
                      .sort(
                        (a, b) =>
                          a.term.localeCompare(b.term) || a.subject.localeCompare(b.subject),
                      )
                      .map((m) => (
                        <tr key={m.id} className="border-t">
                          <td data-label="Student" data-primary="" className="py-2 font-semibold">
                            {m.students?.full_name}
                          </td>
                          <td data-label="Term">{m.term}</td>
                          <td data-label="Subject">{m.subject}</td>
                          <td data-label="Assessment">{m.assessment}</td>
                          <td data-label="Score" className="font-bold">
                            {Number(m.score)}/{Number(m.max_score)}
                          </td>
                          <td data-label="Feedback" data-full="" className="text-muted-foreground">
                            {m.comment ?? "—"}
                          </td>
                          <td data-label="Status" data-badge="">
                            <Status mark={m} />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}

export function Gradebook({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { students, marks } = useData();
  const { data: assigned = [] } = useQuery({
    queryKey: ["assignments", userId],
    queryFn: async () => {
      const r = await supabase.from("teacher_assignments").select("*").eq("teacher_id", userId);
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
  const classes = [
    ...new Set(
      [...assigned.map((a) => a.class_name), ...students.map((s) => s.class_name)].filter(Boolean),
    ),
  ].sort();
  const [klass, setKlass] = useState(""),
    [subject, setSubject] = useState(""),
    [picked, setTerm] = useState("");
  const { data: settings } = useSchoolSettings();
  const term =
    picked || (settings ? academicPeriod(settings.academic_year, settings.current_term) : "");
  const c = klass || classes[0] || "";
  const subjects = [
    ...new Set([
      ...assigned.filter((a) => a.class_name === c).map((a) => a.subject),
      ...marks.filter((m) => m.students?.class_name === c).map((m) => m.subject),
    ]),
  ].sort();
  const subj = subject && subjects.includes(subject) ? subject : (subjects[0] ?? "");
  const rows = students.filter((s) => s.class_name === c && s.active);
  const cells = marks.filter(
    (m) => m.students?.class_name === c && m.subject === subj && m.term === term,
  );
  const cols = [...new Set(cells.map((m) => m.assessment))];
  const drafts = cells.filter((m) => resultState(m) === "Draft" && m.teacher_id === userId);
  return (
    <>
      <Card
        title="Class gradebook"
        subtitle="Select a class, subject and term to review marks."
        bodyClass="panel-flush"
      >
        <div className="portal-toolbar gradebook-filters">
          <label className="portal-field">
            <span>Class</span>
            <select
              value={c}
              onChange={(e) => setKlass(e.target.value)}
              className={field}
              aria-label="Gradebook class"
            >
              {classes.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="portal-field">
            <span>Subject</span>
            <select
              value={subj}
              onChange={(e) => setSubject(e.target.value)}
              className={field}
              aria-label="Gradebook subject"
            >
              {subjects.length === 0 && <option value="">No subjects yet</option>}
              {subjects.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="portal-field">
            <span>Reporting period</span>
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className={field}
              aria-label="Gradebook term"
            >
              {settings &&
                periodChoices(marks, settings.academic_year).map((t) => (
                  <option key={t} value={t}>
                    {t.includes(" · ") ? t : "Earlier records · " + t}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <p className="gradebook-help text-sm text-muted-foreground">
          Only published marks are visible to families. Repeated assessments are listed together.
        </p>
        {rows.length === 0 ? (
          <p className="portal-empty">No students in this class yet.</p>
        ) : cols.length === 0 ? (
          <p className="portal-empty">
            No marks for this subject and term yet. Use Enter marks to add an assessment.
          </p>
        ) : (
          <div className="portal-table-wrap record-list grade-list">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  {cols.map((a) => (
                    <th key={a}>{a}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td data-label="Student" data-primary="">
                      <b>{s.full_name}</b>
                    </td>
                    {cols.map((a) => {
                      const items = cells.filter(
                        (x) => x.student_id === s.id && x.assessment === a,
                      );
                      return (
                        <td data-label={a} key={a}>
                          {items.length
                            ? items.map((m) => (
                                <div key={m.id} className="flex flex-wrap items-center gap-2 py-1">
                                  <b>
                                    {m.score}/{m.max_score}
                                  </b>{" "}
                                  <Status mark={m} />
                                </div>
                              ))
                            : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="portal-table-foot">
          <span>{rows.length} students</span>
          <span>{drafts.length} drafts</span>
        </div>
      </Card>
      <div className="portal-notice">
        <b>Before publishing:</b> Confirm scores and term selection. Submit results under Results
        review for leadership approval.
      </div>
    </>
  );
}

export function DraftCount({ userId }: { userId: string }) {
  const { marks } = useData();
  const n = marks.filter((m) => resultState(m) === "Draft" && m.teacher_id === userId).length;
  return <>{n}</>;
}
