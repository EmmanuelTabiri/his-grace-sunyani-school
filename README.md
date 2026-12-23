# His Grace Academy

The school website and staff and family portal share one React application. This redesign is based on revision `cd28fc9` of [the school repository](https://github.com/EmmanuelTabiri/his-grace-sunyani-school). It keeps the existing TanStack Start server, Supabase accounts, email handlers, role policies, storage and database migrations.

## Run locally

Use Node.js 22.20 or a compatible later version. The commands below use the repository's Bun lockfile. With Bun installed, `bun` can replace `npx bun`.

1. Extract the archive and open the `his-grace-academy` directory in a terminal.
2. Run `npx bun install --frozen-lockfile`.
3. For a new working copy, copy `.env.example` to `.env`. Fill the public project ID, URL and publishable key for a configured school environment. Use the same values for the server and Vite entries unless the host supplies a separate runtime URL. Keep service keys and email webhook secrets in the host's server settings.
4. Run `npx bun run dev` and open the address shown by Vite.

For an existing Lovable project, retain its project settings and managed environment. The archive excludes local credentials, deployment links, installed packages and build outputs. The application expects the original database schema, functions and storage buckets. This redesign requires no new migration. Do not replay the migration history against an existing school database.

## Changes to review

- The public routes in `src/routes` share a header, menu, footer and school contact details. Contact messages retain the existing table structure. The selected topic appears in square brackets at the start of the message.
- The portal uses the signed-in user's existing roles. Teachers can record a class register, enter several marks in one assessment and send scores for review. The head teacher or administrator can approve and publish results. Families can select a linked pupil and find homework, published results and receipts. Administrators can open the enquiries inbox. Accountants open directly on fees and can switch to shop sales.
- New marks save the academic year and term together in the existing text field, for example `2026/2027 · Term 1`. Existing term-only records keep their original values. Check the school year and term in School settings before the first entry. External reports filtering by exact term text may need to recognise both formats.
- The existing payment procedure records instalments and issues receipt references. The shop and fee screens fetch the ledger in pages and check for missing or duplicate rows. Very large ledgers still require multiple requests and load the matching rows into browser memory.
- The local crest and photographs under `public/school` come from the school's existing web assets. Newsreader and Instrument Sans are self-hosted with their licence files. Public pages use `src/school.css` and the private workspace uses `src/portal.css`.

## Verify and release

Run these commands from the project directory.

```sh
npx bun run test
node node_modules/typescript/bin/tsc --noEmit
npx bun run build
npx bun run preview
```

Use a staging project with assigned test accounts before publication. Verify email sign-in and recovery, each role's access, attachment uploads, the contact inbox, attendance, mark approval and publication, linked pupils, payments and PDF receipts. Check totals against a known ledger. Confirm public contact details, school photographs and academic settings with the office.

Deploy through the existing TanStack Start hosting setup with its server runtime and environment. Preserve the connected repository's published history. Merging or pushing to the connected branch can sync changes to Lovable.

## Separate offline demonstration

The supplied `His-Grace-Academy.html` opens in a browser. Choose **School portal** to try any of six workspaces and **Demo roles** to switch. In this file, fictional records live in memory and disappear on reload. Email, authentication and file uploads are simulated or unavailable. External phone, email, map and WhatsApp links can open their usual apps. Use fictional information only. The role chooser is exclusive to the demonstration and is absent from the connected application.

