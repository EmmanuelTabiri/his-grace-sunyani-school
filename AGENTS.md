<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Portal data is read/written from the browser client with RLS; roles live in public.user_roles and the first signup becomes admin (trigger) — keeps access server-enforced without extra API layers.
- Fees are charges; fee_payments is the immutable receipt ledger, written only by the locked finance (administrator or accountant) payment RPC; legacy paid-fee receipts remain available for compatibility.
- Admin and head teacher share student management; head teacher role changes are teacher-only and exclude leadership accounts, enforced by RLS as well as UI checks.
- Scope public website styling beneath .public-site so private portal design remains unchanged; centralize illustrative media and public event queries for consistent public pages.
- Contact enquiries use browser inserts with insert-only visitor access and administrator-only reads; display success only after the database accepts the enquiry.
- Keep owner-supplied gallery photographs in a separate asset-backed gallery collection, distinct from generated illustrative public imagery.
- Use an asset-backed owner photograph for the home opening image through public-content; keep its real-photo status distinct from illustrative learning images.

- School operations use browser queries under RLS; attendance is assignment-scoped and mark approval/publication is trigger-enforced to protect family records.
- Public WhatsApp links use the browser-safe contact module and shared SiteLayout, keeping the destination consistent across public pages without adding chat controls to private portals.

- Authentication emails use the managed email SDK and a shared school-brand header; keep all six action types and let the SDK verify webhook callers.

- Store explicitly approved public news separately from portal announcements; public reads must never expose the private announcement collection.

- Money access goes through is_finance() (administrator or accountant) in RLS and RPCs; shop sales are an add-only receipt ledger whose total and receipt number are set by a database trigger, never by the browser. Finance student lookups use list_finance_students (id, name and class only), never a broad accountant read of student family or medical fields.
