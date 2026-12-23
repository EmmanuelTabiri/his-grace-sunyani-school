import { classroomUrl } from "@/lib/school-photos";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SiteLayout, meta } from "@/components/SiteLayout";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => {
    const tags = meta(
      "Set New Password",
      "Choose a new password for your His Grace Academy portal account.",
    );
    return { ...tags, meta: [...tags.meta, { name: "robots", content: "noindex" }] };
  },
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const password = String(values.get("password"));
    if (password !== values.get("confirm")) {
      toast.error("The passwords don’t match. Please check both fields.");
      return;
    }
    if (busy) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    navigate({ to: "/portal" });
  }
  return (
    <SiteLayout>
      <section className="wrap sign-in">
        <div className="sign-photo">
          <img src={classroomUrl} alt="Inside a His Grace Academy classroom" />
        </div>
        <div className="sign-panel">
          <span className="eyebrow">School portal</span>
          <h1 className="mt-2">Set a new password</h1>
          <p className="mt-3">
            Use at least six characters. Enter your new password twice to confirm it.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            {["password", "confirm"].map((name) => (
              <label key={name} className="block font-semibold">
                {name === "password" ? "New password" : "Confirm new password"}
                <input
                  name={name}
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={6}
                  required
                  className="mt-1 w-full rounded-md border bg-background px-4 py-3"
                />
              </label>
            ))}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={visible}
                onChange={(e) => setVisible(e.target.checked)}
              />
              Show passwords
            </label>
            <button disabled={busy} className="btn-primary w-full justify-center">
              {busy ? "Saving…" : "Save password"}
            </button>
          </form>
          <p className="sign-help">
            <Link to="/auth">Back to sign in</Link>
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
