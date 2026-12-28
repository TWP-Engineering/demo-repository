# Session Timeline — 2026-11-23

Summary of the work done in this session on the `feature/expedition-calendar`
branch, covering local environment setup, the Expedition Overview tab, the
Performance Review tab, a standalone demo deployment, and six follow-on
feature builds.

## 1. Local environment setup

- Diagnosed why the local dev server was failing: `.env` pointed
  `DATABASE_URL` at port 5544, but no Postgres was listening there (the
  system Postgres service runs on 5432 with different credentials).
- Initialized a dedicated local Postgres instance on port 5544 (trust auth,
  for local testing only), created the `twp` database, and ran all pending
  Drizzle migrations.
- Fixed login: seeded an admin user (`william@thewildernessproject.org`),
  working around a `server-only` import guard that blocks running seed
  scripts outside Next's bundler (`NODE_OPTIONS="--conditions=react-server"`).

## 2. Expedition Overview — first pass

- Added an **Add Event** button to the Plan tab (previously only on Calendar),
  reusing the existing dialog.
- Extended the Add Event form to cover all Plan columns (Code, Basin, River,
  Start/End, Personnel), made every field optional with sensible fallbacks
  (title defaults to Code/River, dates default to today).
- Added confirmation dialogs before saving an edit or deleting an expedition.

## 3. Performance Review tab — research and first build

- Researched what the Reviews tab needed via the Nov 3 "Dashboard review"
  meeting notes and the recurring Build Plan status PDFs in Drive.
- Built three previously-placeholder sections:
  - **Documents** — upload/download SOPs, Health & Safety policies, and
    performance review files per team member (S3-backed).
  - **AI Summary** — on-demand summary of a person's reviews/development
    plan via the Vercel AI Gateway (needs `AI_GATEWAY_API_KEY` to actually run).
  - **Expedition Feedback** — imported from a real "Post Expedition Review"
    Google Form export (75 Expedition Lead / Research Lead ratings extracted;
    team-level categories like land support/boat captains were left out as
    unreliable to attribute to one person).
- Imported the real "2026 Expeditions Plan" sheet (CSV export) — 46
  expeditions with personnel, via a reusable import script
  (`scripts/import-expeditions-csv.ts`) that mirrors the existing live
  Google Sheets sync logic.

## 4. Local roster cleanup

- Diagnosed why Reviews looked empty: zero rows in `team_members` locally
  (the real roster spreadsheet isn't present on this machine).
- Seeded 111 local-test team members derived from the names already present
  in the imported expedition/feedback data.
- Cross-referenced the "TWP Operations" Google Drive access list (33 people)
  to trim that down to 23 real matches, merging duplicate name-spelling rows
  (e.g. "Dylan Rice" / "Dylan RIce") before removing the rest.

## 5. Standalone demo deployment

- Deployed a separate Vercel project (`twp-operations-demo`, under your own
  Vercel account) fully decoupled from Johan's GitHub repo and the
  dev/test/main promotion flow — deployed straight from local files via the
  Vercel CLI.
- Provisioned a Neon Postgres database via the Vercel Marketplace, migrated
  it, and cloned the local dataset into it (`pg_dump` / `psql` restore),
  including the admin login.
- Disabled Vercel's default Deployment Protection (SSO) so the link is
  reachable without a Vercel account.
- Replaced the 23-person roster with **5 fictional demo profiles** (Alex
  Carter, Priya Shah, Jordan Lee, Maria Santos, Ben Okafor) with deliberately
  varied review history, development plans, and expedition feedback —
  covering all four review-status badges (OK / Due soon / Overdue / No
  review on record).
- Created a demo admin login: `admin@demo.local` / `admin` (both environments).

## 6. UI cleanup round

- Moved the AI Summary card to the top of the Reviews profile page and
  disabled its button with a "Disabled for now for testing" note.
- Fixed the Plan table's Personnel column overlapping the Edit/Delete
  buttons (added truncation + pinned the actions column).
- Calendar: removed the "+N more" truncation so every event shows; added
  demo Packing days (none existed before); Packing events now have a dotted
  border, Other stays as-is.
- Added a per-expedition color picker — first a fixed 9-swatch palette, then
  simplified to a single button opening the native OS color wheel (any
  color, excluding presets close to Packing's reserved purple / Other's
  reserved yellow).
- Restricted all create/edit/delete actions on the Expedition Overview tab
  to admins only (previously any logged-in user could mutate).
- Plan tab rows are now tinted by their expedition's chosen color and
  clustered together (fixed an earlier bug where the single large
  "no color" group was dominating the top of the list by date).

## 7. Captured 20 columns from the real sheet

Added the rest of the "2026 Expeditions Plan" sheet's columns that weren't
previously imported (Category, Country, Status, Priority Ranking, Est.
distance, Typical seasonality, Water reliability, Feasible/Optimal period,
River habitat, Watercraft, Wildlife rating, Max allocated days, Permits &
permissions, Prep/pack days, River justification, Strategic reason, River
Recce documents, Storytelling importance) — stored mostly as free text since
the source sheet itself isn't consistently formatted. Shown behind a
collapsible "More fields" / per-row "More" toggle in the Edit dialog and
Plan table respectively, and backfilled onto all 46 imported expeditions.

## 8. Six follow-on features

**Performance Review:**
- **Structured review categories** — reviews now hold a repeatable
  Category / Competency / Rating / Comments list (matching the real
  "Research → Process → Good" structure found in the performance review
  templates), rated on the official 4-tier scale from "Performance Review
  Structure.docx" (Excelling / Good / Underperforming / Significant Issues).
- **Manager-scoped access** — no new login role; a logged-in user
  automatically sees only "their reports'" review data if their login email
  matches a `team_members` row listed as someone's manager. Admins still see
  everyone. Added an admin-only manager-assignment dropdown on each profile.
- **Review-deadline reminders** — new "Performance Reviews" trigger in the
  existing mailing-list/alert system; emails the assigned manager if one
  exists, otherwise the configured fallback mailing list. Runs on the same
  6-hour in-process schedule as the other alerts.

**Expedition Overview:**
- **Pre/post-expedition emails** — a checkbox on Add/Edit Expedition sends a
  pre-trip notice (3 days before start) and a post-trip feedback request
  (1–3 days after end) to assigned personnel. Email copy is placeholder text
  pending real content.
- **Double-booking detection** — a warning banner flags the same person
  assigned to two overlapping expeditions.
- **"Who's Where" sidebar** — a toggleable panel showing each team member's
  current or next expedition.

## 9. Demo data for the new features

- Linked Ben Okafor as performance manager of Alex Carter and Jordan Lee.
- Created a demo manager login, `manager@demo.local` / `manager`, locally
  (the same account on the shared Neon demo database was blocked by an
  internal safety check and is still pending).
- Enabled automated expedition emails on two real imported expeditions near
  today's date to exercise the new scheduler.

## 10. Double-booking banner made collapsible

The conflict-warning banner on Expedition Overview is now a collapsible
disclosure instead of always showing the full list - starts collapsed,
showing just the "N double-bookings detected" summary line until clicked.

## 11. Boss user-test-session feedback round

A round of fixes and additions from a live test session with Johan,
covering both tabs:

**Performance Review:**
- **Work contract status** - the Documents card now shows an "Up to date /
  Due soon / Overdue" badge for the work contract (same 30-day window
  convention as review status), plus a new "Work Contracts" email reminder
  trigger (1 month out) using the same mailing-list/manager-routing pattern
  as the review reminders.
- **Development plan overdue flag** - a target-date item still marked
  "Open" past its date now shows a red "Overdue" badge; the list sorts by
  target date (soonest first) instead of creation date.
- **Manager column** added to the main Reviews list (previously only visible
  on a profile page).
- **Back button** on the Reviews profile page, back to the main list.

**Expedition Overview:**
- **Fixed a light-theme bug** - expedition colors used a translucent overlay
  that looked vivid against dark theme's near-black background but washed
  out to a pale, indistinguishable tint against light theme's white.
  Switched to a solid fill with automatically-computed white/black contrast
  text, so colors read correctly in both themes (calendar chips and Plan
  table row tints).
- **Export for Google Calendar** - an Export button downloads an `.ics` file
  of every event for one-time import into Google Calendar or similar. A real
  live two-way sync (push to everyone's calendar automatically) was
  explicitly scoped out for now - this covers what was actually needed.
- **Plan tab sort + search** - a "Sort by: Date / Country / Expedition"
  dropdown (Date keeps the existing color-clustering; Country/Expedition
  replace it with plain alphabetical order), a visible Country column, and a
  single search box matching Code/River/Basin/Country/personnel
  name-or-role (covers searching by country, river, or role like "Research
  Lead"/"Expedition Lead" in one control).
- **Availability panel** - the Who's Where sidebar now has a date-range
  picker; set a range and it switches from "where is everyone" to "who's
  available vs. already on a trip" for that range, for staffing a new
  expedition.
- **Richer trip summary on click** - the popover shown when clicking a
  calendar event now also surfaces Country, Category, and Status, not just
  Basin/River.

## Known limitations / follow-ups

- Real email sending still uses a placeholder Resend API key in both
  environments — reminder and trigger emails will attempt to send and fail
  silently (logged, not crashing) rather than actually arrive. William to add
  the real key himself once available.
- The demo admin/manager accounts and the 5 fictional team members are
  explicitly temporary test data, to be removed before this goes live for
  real.
- `src/db/seed.ts` has two pre-existing lint errors (`prefer-const`)
  unrelated to this session's changes - left alone per project convention.

## 12. Follow-up round on open items (2026-11-25)

- **Click-on-person navigation** - names in the Who's Where sidebar (both the
  "where is everyone" list and the date-range availability list) now link to
  that person's Reviews profile page (`/reviews/[memberId]`); access is
  enforced by the existing admin/manager scope on that page (redirects to
  `/dashboard` if unauthorized), so the link is always safe to show.
- **Demo manager login created on the shared Neon demo database** -
  `manager@demo.local` / `manager`, matching the local credentials exactly.
  Created via better-auth's admin API (same mechanism as the in-app "Team"
  dialog) rather than a direct DB write, so it goes through the real
  password-hashing path. Ben Okafor's `team_members.email` on the demo DB was
  already set to `manager@demo.local` from a prior session, so manager-scoped
  access (Alex Carter, Jordan Lee) works immediately. Verified by signing in
  as the new account.
- **Pre/post-expedition email copy written** - replaced the placeholder text
  in `pre-expedition-email.tsx` and `post-expedition-email.tsx` with real
  copy. The pre-trip notice now also names the river/basin/country when the
  expedition has them set (`expedition-email-alerts.ts` passes these through
  from the `events` row) and lists concrete pre-departure reminders
  (paperwork/permits, kit, contacting the Expedition Lead). The post-trip
  email keeps it simple - no feedback-form link exists anywhere in the
  codebase yet, so it still says a team member will follow up with the form
  rather than inventing a URL.

## 13. Who's Where sidebar polish (2026-11-25/26)

- Moved to the left side of the Expedition Overview layout, defaults to open,
  and is searchable (filters both the location list and the availability
  list by name).
- The collapse toggle moved out of the page's top toolbar and into the
  sidebar's own header, directly above the team list, so it's a self-
  contained panel instead of a button that controls something far away.
- Deployed to the demo site (`twp-operations-demo.vercel.app`) via
  `vercel deploy --prod` straight from local files, same as the original
  decoupled demo deployment.

## 14. Code cleanup and feature investigation (2026-11-26)

Ran an investigation pass over the whole feature set built this cycle for
duplication and natural next features, then implemented what it found.

**Cleanup:**
- The four alert schedulers (`contract-alerts-scheduler.ts`,
  `review-alerts-scheduler.ts`, `expedition-email-scheduler.ts`,
  `fleet-alerts-scheduler.ts`) were byte-for-byte identical in shape. Replaced
  with one `createIntervalScheduler(label, task)` helper in
  `src/lib/scheduler.ts`; each file is now a one-line call.
- `review-alerts.ts` and `contract-alerts.ts` had an identical `daysUntil()`
  helper and an identical "manager's email, else fall back to the mailing
  list" block. Moved `daysUntil` into `src/lib/utils.ts` and extracted
  `resolveManagerOrFallbackRecipients()` into `src/lib/alert-recipients.ts`.

**New features:**
- **Rescue insurance expiry alert** - new `Rescue Insurance` alert trigger
  (enum value) and `team_members.rescue_co_alert_sent_for_expiry` dedup
  column (migration `0052`), mirroring the work-contract reminder exactly:
  status function (`rescue-insurance-status.ts`), email template, alert
  checker, scheduler, cron route, and a mailing-list entry. A status badge
  was added next to Work Contract on the Reviews profile's Documents card.
  Deliberately did **not** add a passport-expiry alert - `passportExpiry` is
  stored as free text, not a real date column, so a reliable due-date alert
  isn't safely buildable without first cleaning that data.
- **Plan tab filter chips** - Status and Priority chip rows under the search
  box on the Plan tab, built from whatever distinct values actually exist in
  the data (the sheet's own columns aren't a fixed enum).
- **Expedition History card** - a team member's Reviews profile now lists
  their past/upcoming assigned expeditions (joining `event_personnel` ->
  `events`), with a badge showing their role on each.
- **Double-booking banner can resolve itself** - each conflict row now has a
  "Remove from X" button per side (admin-only, confirmation dialog), calling
  a new `removeEventPersonnel` action that drops just that one
  `event_personnel` row instead of requiring a full trip edit.

**Not built - needs a decision first:** a real feedback-form link for the
post-expedition email (the 5th idea from the investigation). The original
feedback data was bulk-imported from an external Google Form whose exact
workflow (who rates whom, one submission vs. several) isn't mirrored
anywhere in the codebase; building a public, unauthenticated write endpoint
without that design decided first felt like the wrong kind of guess to make.

Migration `0052` was applied to the local dev DB... except local Postgres
(port 5544) wasn't running in this session, so that one is still pending
locally. It **was** applied to the shared Neon demo database, and the demo
site was redeployed and smoke-tested (sign-in, Reviews list, a Reviews
profile, and Expeditions all returned 200) afterward.

## 15. Merged feature/expedition-calendar into dev (2026-11-26)

Resolved the branch-divergence problem flagged above. On `dev`:

- `git merge feature/expedition-calendar --no-edit`. Conflicts were all in
  the migration history: both branches had independently added their own
  migrations numbered 0043-0046 (dev: checklist client-submission id, driver
  app submissions, dropped vehicle photos, vehicle parked-at; feature branch:
  the entire events/reviews schema foundation). Kept dev's 0043-0046 files
  as-is (its real, continuously-applied lineage), discarded the feature
  branch's same-numbered and later (0047-0052) migration files and
  snapshots entirely, then ran `drizzle-kit generate` fresh against the
  merged `schema.ts` - produced one consolidated migration
  (`0047_square_mister_fear.sql`) with every CREATE TABLE/ALTER TABLE the
  feature branch needed, pure-additive (no drops). `env/server.ts` and
  `proxy.ts` had small real conflicts (each branch added its own env var /
  matcher exclusion) - merged by hand to keep both.
- Verified before pushing: full typecheck, lint, and `next build` all clean
  on the merged tree (both branches' routes present:
  driver-app/checklists/fleet alongside expedition/reviews/rescue-insurance).
- Pushed to `origin/dev` (`5cb4ad1`).
- **Did not promote to `test`/`main`.** Ran
  `promotion create test --no-pr`; the harness itself printed a hard stop
  demanding an explicit "Are you sure you want to promote dev directly into
  test without a pull request?" confirmation before it would accept
  `--force`. Asked the user that exact question - they said no for now.
  `test`/`main` are therefore still exactly where they were; only `dev`
  moved. Revisit when ready to actually promote.

## 16. 2027 expedition + team roster import (2026-11-26)

User provided a new "TWP Expedition Calendar 2027 - 2027 Expeditions Plan"
CSV export (Downloads folder) with a noticeably different column layout than
2026's sheet - no real expedition codes yet (that column actually holds a
YES/NO/MAYBE confirmation flag), a single combined "Prioroty" column instead
of separate Status/Priority Ranking, and none of the extra descriptive
columns (seasonality, water reliability, feasible/optimal period, river
habitat, wildlife rating, justification, strategic reason).

Asked and confirmed before touching anything: target was the demo site only
(local Postgres wasn't reachable this session; no access to the real
test/main database either way), and 2026 should stay - 2027 added alongside
it, not replacing it.

- Found `syncExpeditionsFromRows` (used by both the live Google Sheets sync
  and the 2026 CSV importer) does a full "delete whatever's missing"
  replace - feeding it 2027-only rows would have deleted all 46 2026
  expeditions. Refactored `expedition-sync.ts`: extracted the per-row
  upsert into a shared helper, and added `upsertExpeditionsFromRows` (same
  upsert, no deletion step) for importing a row source that only ever
  covers part of the table.
- Wrote `scripts/import-expeditions-2027-csv.ts` with its own column
  mapping for the 2027 layout, using a `2027_row_N` sourceRowKey prefix
  (can't collide with 2026's `row_N` keys) and the new additive upsert.
  Imported 48 of 58 rows (10 skipped - no dates yet, e.g. Cuando, Kwango
  DRC, Odzi, the still-"NO"/recce-pending trips).
- Wrote `scripts/clear-fake-demo-team-members.ts` and ran it first - deleted
  the 5 fictional demo profiles (Alex Carter, Priya Shah, Jordan Lee, Maria
  Santos, Ben Okafor), cascading away their fake reviews/plans/feedback.
- Ran the existing `seed-team-from-imports.ts` to derive a real roster from
  both years' combined personnel names: **135 team members**, all 607
  `event_personnel` rows backfilled with a `team_member_id`. Demo DB now
  has 94 expedition events total (46 2026 + 48 2027).
- Note on data quality: the derivation is a naive "last word = surname"
  split of free text, so a handful of entries aren't real individuals -
  `"Angolan Captains"`, `"2 x DNPW rep"`, `"Afrisos"` (reads like an org),
  and likely-duplicates from inconsistent spelling across rows (e.g.
  `"Alfredo"` vs `"Alfredo Angola"`). Last cycle's 2026 roster got cleaned
  up by cross-referencing a real Google Drive access list - no equivalent
  source was available this session, so this was left as-is rather than
  guess who's real. [CHECK] before relying on the roster for anything
  beyond demoing.
- Side effect: `manager@demo.local`'s login still exists (better-auth user
  record untouched) but no longer resolves to any team member, since it was
  keyed to the now-deleted fake "Ben Okafor" row - it'll show no
  manager-scoped access until re-pointed at a real imported name.
- Code (the sync refactor + both new scripts) typechecked, linted, and
  built clean; committed and pushed to `dev` (`359aace`). Did not redeploy
  the demo site for this - nothing in the running app's code changed, only
  one-off scripts not invoked by it; the data itself was already live via
  direct DB writes.

## 17. Vercel/GitHub repo migration - blocked on access (2026-11-26)

User wants the demo Vercel project (`twp-operations-demo`) to stop deploying
from a local clone of Johan's repo and instead auto-deploy via a proper Git
connection to their own org's repo,
`https://github.com/TWP-Engineering/demo-repository` (private), making this
same working directory the new primary working copy (origin repointed,
Johan's repo no longer tracked here).

- Confirmed current state: `twp-operations-demo` has no Git connection at
  all today (`vercel git` shows only `connect`/`disconnect` available) -
  every deploy so far has been a manual `vercel deploy` from local files.
- `git ls-remote` against the new repo returned "Repository not found" -
  GitHub's standard indistinguishable response for "doesn't exist" vs.
  "exists but you can't see it." Checked which identity is cached here via
  `git credential fill`: **`william-vj-sousa`** (the same account already
  pushing to Johan's repo this whole session). User confirmed this is their
  personal account, not their work one, and it doesn't yet have access to
  the new org repo - they're going to re-login (presumably switching which
  GitHub identity this machine's Git Credential Manager has cached, or
  accepting a pending org invite) to fix that.
- **Next steps once access is confirmed** (re-run `git ls-remote` to check):
  1. Point this folder's `origin` at `TWP-Engineering/demo-repository`,
     replacing Johan's repo.
  2. Push all local branches (`main`, `dev`, `test`,
     `feature/expedition-calendar`) so none of this history is lost.
  3. `vercel git connect` the `twp-operations-demo` project to the new repo,
     switching from manual `vercel deploy` to auto-deploy-on-push.
- `gh` CLI isn't installed on this machine, so repo/org access changes need
  to happen on github.com directly (or install `gh` and run
  `gh auth login`), not from here.

## 18. Vercel/GoDaddy migration, continued (2026-11-30)

- Added `.github/dependabot.yml` (npm + docker ecosystems, weekly, minor/patch
  grouped) for automated dependency-update PRs. Dependabot security
  alerts/updates still need to be toggled on manually in the GitHub repo's
  Settings -> Code security (a web UI setting, not CLI-reachable).
- Traced the live site properly this time and corrected last session's
  assumption: `thewildernessprojectoperations.org` is **not** on Vercel.
  GoDaddy (`ns11`/`ns12.domaincontrol.com`) is only the domain
  registrar/DNS host. The app itself runs on a **Hostinger VPS**
  (`srv1630209.hstgr.cloud`, `187.124.112.200`), built from this repo's own
  `Dockerfile`.
- Tried to connect the existing personal-account Vercel project
  (`williamvjsousa-9985s-projects/twp-operations-demo`) to the org's repo via
  native Git integration - blocked: Vercel's Hobby plan refuses to connect to
  a **private** repo owned by a GitHub org ("Upgrade to Pro to continue").
- Built a free workaround instead of paying: added
  `.github/workflows/deploy.yml`, a GitHub Actions job that runs
  `vercel build`/`vercel deploy --prebuilt --prod` via the Vercel CLI (needs
  a `VERCEL_TOKEN` repo secret, not yet added) on push to `main`. This
  bypasses Vercel's native Git integration entirely, so the Hobby-plan
  restriction never applies.
- Explored transferring `twp-operations-demo` to a separate "work" Vercel
  account instead - blocked again: Vercel's project-transfer dialog only
  offers teams you're already a member of, and inviting a member to a team
  requires that team to be on Pro. Researched Pro pricing ($20/mo per seat,
  per vercel.com - [CHECK] against the live pricing page before budgeting).
- Resolved by discovering (via the Claude-in-Chrome browser, once connected)
  a separate, already-existing Vercel account called **`twp19`** (still
  Hobby plan) that already has a project `demo-repository` natively
  Git-connected to `TWP-Engineering/demo-repository`'s `main` branch,
  deploying to `demo-repository-twp19.vercel.app`. See the
  `twp-vercel-accounts` memory for the full account map.
- That project's latest build was failing
  (`Command "npm run build" exited with 1`) because it had **zero
  environment variables** configured. Root cause: `src/env/server.ts`
  validates `process.env` with Zod at import time, and several API routes
  (via `src/lib/s3.ts`) import it, so `next build`'s page-data collection
  step throws when required vars are missing. Confirmed the Hobby-plan Git
  integration only worked here because William had deliberately set
  `TWP-Engineering/demo-repository` to **Public** on GitHub (intends to
  revert to private later) - that workaround is what let a Hobby-plan team
  connect at all.
- Filled in 12 placeholder environment variables (Production + Preview) in
  `twp19/demo-repository` via the Vercel dashboard (bulk-pasted as a
  synthetic `paste` event into the Key field, since a plain scripted
  `.value` set doesn't trigger Vercel's multi-line-paste parser) just to get
  the build green, generating one real value (`BETTER_AUTH_SECRET`) rather
  than faking it. Redeployed - build succeeded ("Ready", ~1m). This
  deployment is **not functionally usable yet**: `DATABASE_URL`, the S3
  credentials, and `RESEND_API_KEY` are all fake, so anything touching the
  database will 500 at runtime. See the `twp-operations-env-vars` memory for
  the full required-vars list.
- Attached `thewildernessprojectoperations.org` and
  `www.thewildernessprojectoperations.org` to the `twp19/demo-repository`
  Vercel project (both pending/unverified). GoDaddy DNS has **not** been
  touched - real traffic still goes to the Hostinger IP, so the live site is
  unaffected so far.
- **Next steps:** retrieve the real production secrets the Hostinger
  deployment actually uses (DATABASE_URL, S3 credentials, RESEND_API_KEY,
  etc. - likely in a `.env` file on the server, reachable via Hostinger's
  hPanel File Manager or SSH). William was about to log into Hostinger's
  hPanel when the session ended. Once retrieved: replace the 12 placeholders
  in `twp19/demo-repository`'s Environment Variables with the real values,
  redeploy, verify the app actually works end-to-end, then update GoDaddy's
  DNS to cut real traffic over from Hostinger to Vercel. Afterward, decide
  whether to revert `TWP-Engineering/demo-repository` to private (would
  need Pro or the GitHub Actions workaround again), and clean up the
  now-likely-obsolete personal-account scaffolding
  (`twp-operations-demo` project/domain, `.github/workflows/deploy.yml`).

## 19. Direction change: self-hosted Hetzner + Dokploy instead of Vercel (2026-12-03)

Abandoned the Vercel path entirely. William is more familiar with Hetzner and
preferred self-hosting over dealing with Vercel's Hobby-plan private-repo
restriction or paying for Pro seats - especially since the app is already
Dockerized for Hostinger, making Dokploy (a self-hosted Docker/Traefik-based
PaaS) a more natural fit than Vercel.

**Server provisioning:**

- Created a Hetzner Cloud server: `ubuntu-8gb-hel1-1`, x86 (CPX31: 4 vCPU /
  7.6GB RAM / 75GB NVMe, ~EUR8.99/mo), Ubuntu 26.04 LTS, Helsinki region.
  Public IP `77.42.83.175`. Went x86 over arm64 (Hetzner's cheaper CAX line)
  because William's new Hetzner account hit a resource limit that blocked
  the arm64 tier he wanted; x86 had no such cap. (A dependency check beforehand
  found nothing in the app that would have blocked arm64 either way - only
  `sharp` is a native module, and it ships arm64 binaries.)
- Hardened the server: rotated the Hetzner-issued root password (forced
  reset on first login), created a non-root `deploy` user with passwordless
  sudo, installed a dedicated passphrase-free SSH key for automation
  (separate from William's personal key, which has a passphrase Claude
  doesn't have and can't use non-interactively), disabled root SSH login and
  password authentication entirely (key-only from here on), and configured
  `ufw` to allow only 22/80/443/3000.
- Installed Dokploy (v0.31.7) via its install script - brought in Docker
  (Swarm mode), its own internal Postgres 16 container, and Traefik v3.8.0
  for reverse proxy/TLS. Dashboard live at `http://77.42.83.175:3000`.
  William claimed the admin account (`william@thewildernessproject.org`).

**Dokploy project setup - "TWP Overview Dashboard":**

- William created the project and its first two services himself (an
  Application named "TWP Dashboard Source Code" and a placeholder Postgres
  db named "Trunk") before asking for help connecting GitHub.
- **GitHub connection got stuck repeatedly - root-caused and fixed across
  several distinct bugs:**
  1. Dokploy auto-creates its own GitHub App per git-provider connection.
     This app defaults to **private** (installable only by its owner's own
     account), so `TWP-Engineering` never appeared as an install target and
     the app silently installed on William's **personal** GitHub account
     instead when he first tried.
  2. Fixed by making the GitHub App public (`Make this GitHub App public`
     under the App's Advanced settings on github.com) so it could be
     installed on the org too.
  3. Installing directly from GitHub's own "Install App" picker (rather
     than through Dokploy's own dynamically-generated link) skipped
     Dokploy's expected OAuth-style `state`-param callback. GitHub's
     `installation.created` webhook then arrived referencing an
     installation Dokploy's database had never been told about, and
     Dokploy's webhook handler rejected it with HTTP 400 "Github
     Installation not found" (confirmed via the GitHub App's own Advanced ->
     Recent Deliveries log, and a redelivery attempt reproduced the same
     400, ruling out a timing race).
  4. Fixed by uninstalling the org installation and reinstalling through
     Dokploy's own state-bearing install link (the same link exposed by the
     external-link icon on Dokploy's Git Providers page), which correctly
     drove the `/api/providers/github/setup` callback this time. Verified
     directly against Dokploy's `github.getGithubRepositories` tRPC endpoint
     that `demo-repository` was now visible before touching the UI again.
- With the connection fixed: set the Application's Provider to repo
  `demo-repository`, branch `main`, and Build Type to **Dockerfile** (the
  repo's existing one at its root - no changes needed to it).
- **Not yet deployed.** Hitting Deploy now would fail the same way the
  Vercel attempt did last session - `src/env/server.ts`'s Zod validation
  needs real `DATABASE_URL`, S3 credentials, `RESEND_API_KEY`, etc., none of
  which are set in this Dokploy Application yet. Still waiting on the real
  production secrets from the Hostinger server (see item 18's unfinished
  "Next steps" above, and [[twp-operations-env-vars]] for the full
  checklist) - asked Johan for these via email this session rather than
  William logging into Hostinger's hPanel himself.
- Decided to self-host Postgres for the app itself as a new Dokploy service
  on the same server (not yet created) rather than keep using Neon, now that
  everything lives on one box anyway.

See the `hetzner-server-access` memory for the server's access details
(SSH key path, Dokploy admin login) and [[vercel-godaddy-migration]] for the
updated overall migration plan now that Vercel is out of the picture.

## 20. Hetzner security lockdown, small feature fixes, and sorting out which demo is which (2026-12-03)

**Hetzner server lockdown:**

- Closed the Dokploy dashboard's port 3000 to the public internet. `ufw`
  alone wasn't enough - Docker's "host" port-publish mode installs its own
  `iptables` rules ahead of `ufw`'s, a well-known Docker/`ufw` interaction
  gap. Fixed with an explicit `DROP` rule in the `DOCKER-USER` chain
  (`iptables -I DOCKER-USER -p tcp --dport 3000 -j DROP`), made persistent
  via `iptables-persistent` (survives reboots and Docker daemon restarts -
  both verified). Dashboard access going forward is via SSH tunnel
  (`ssh -i ~/.ssh/id_ed25519_hetzner -L 3000:localhost:3000 deploy@77.42.83.175`),
  using the same dedicated automation key from earlier in this session - no
  new key was needed.

**Calendar year-view bug fix:**

- Fixed a real bug: in Expedition Overview's Calendar tab, Year view, the
  entire month card was one clickable element (including the event list
  items), so clicking an expedition always navigated into Month view instead
  of showing its details popover. Separated each event into its own click
  target (`EventPopover` + `stopPropagation`) so clicking an expedition now
  opens its details, matching Month view's existing behavior; clicking
  elsewhere on the card still navigates to that month. (`expedition-calendar.tsx`)

**Reviews list: per-column search + avatar placeholder:**

- Split the server-rendered Reviews table into a new client component
  (`reviews-table.tsx`) so each column (Name, Manager, Last Review, Next Due,
  Status) has its own independent search input in the header, narrowing rows
  by that column's displayed value.
- Added a circular initials-based placeholder (e.g. "AB") to the left of
  each name - no real profile photos exist yet, this is just a visual
  placeholder for where one would go later.

**Sorting out which "demo" is actually live** - this took a few wrong turns
and is worth recording clearly so the next session doesn't repeat them:

- There are now **three separate deployments** that can all plausibly be
  called "the demo", only one of which is actually usable:
  1. **`twp-operations-demo.vercel.app`** (personal Vercel account,
     `williamvjsousa-9985s-projects`) - the **real, working demo** with a
     real database and real login (`william@thewildernessproject.org`, and
     presumably the `admin@demo.local`/`manager@demo.local` logins from
     earlier sessions). **Not Git-connected** - every deploy is a manual
     `vercel deploy --prod` run from this local repo's working tree (the
     `.vercel/project.json` here is already linked to it).
  2. **`demo-repository-twp19.vercel.app`** (`twp19` team) - the one with
     native Git integration to `TWP-Engineering/demo-repository`, set up two
     sessions ago. **Currently not usable at all** - confirmed by testing
     directly: sign-in fails for everyone with "Invalid origin" (Better
     Auth's trusted-origin check rejecting the placeholder
     `NEXT_PUBLIC_APP_URL`), separate from the already-known fake
     `DATABASE_URL`/S3/email placeholders.
  3. **`.github/workflows/deploy.yml`** - a GitHub Actions workflow that
     tried to deploy to the *personal* Vercel project on every push to
     `main`, left over from before `twp19` was discovered. Confirmed via its
     Actions log that it was failing every run (`Error: You defined
     "--token", but it's missing a value` - the `VERCEL_TOKEN` secret this
     needed was never added, per earlier session notes). Since it was
     never going to work and `twp19`'s own native Git integration was the
     intended real path, **deleted it outright** rather than fixing it.
- **Practical upshot:** when a push to `main` triggers both an Actions run
  and a Vercel Git-integration build, check which one you're looking at
  before concluding something's broken - the Actions failure here looked
  alarming but was entirely unrelated to the actual deployment, which had
  succeeded.
- Every feature change in this session (calendar fix, per-column search,
  avatar placeholder) was pushed through `dev -> test -> main` and then
  separately deployed to `twp-operations-demo` via manual `vercel deploy
  --prod`, since that's the only one of the three that actually works.
- **Caching gotcha:** after each manual deploy, the already-open browser tab
  kept showing the pre-fix behavior until a hard reload
  (`location.reload(true)`) - not a real deployment failure, just a stale
  client-side JS bundle. Worth doing a hard refresh before concluding a
  freshly-deployed fix "didn't work."

**Promotion workflow note:** `.agent_core/harness/main.py promotion create
<test|main> --no-pr --force` requires a `GITHUB_TOKEN`, which this project
doesn't have configured (by design, per project convention - no PR work
expected). Since this blocked the harness entirely for `dev -> test -> main`
promotions, fell back to plain `git merge --ff-only` + `git push` for each
hop instead, with explicit user confirmation first each time - a deliberate,
occasional exception to the project's normal "use the harness for
promotions" rule, not a new default.

## 21. Hostinger -> Hetzner production migration: data, env vars, and a broken deploy pipeline (2026-12-16)

William is migrating the live production app off the old Hostinger VPS
(built and managed by a colleague's friend, access never previously held)
onto the already-provisioned Hetzner + Dokploy server from session 19-20.
This session did the actual data migration and got a real deploy working
end-to-end.

**Access:**

- Generated a new dedicated, passphrase-free SSH key pair
  (`~/.ssh/id_ed25519_hostinger`) for this one purpose, following the same
  per-server-key convention as the existing Hetzner automation key. The
  colleague's friend added the public key to `root` on the Hostinger box
  (`187.124.112.200` / `srv1630209.hstgr.cloud`); root access confirmed
  working.
- **Flagged to William before going further:** this Hostinger server is not
  dedicated to TWP - it's a shared Dokploy host also running several
  unrelated clients' apps and databases (`umbono-dashboard`, `urbaniq`,
  `walt-procurement`, `middelman`, `betterisk-uwrite`, `puttcup`, `buffer`).
  Root access technically reaches all of them; scoped every action strictly
  to the two TWP containers (`twpoperations-twpoperationsdashboard-x2or0h`
  app, `twpoperations-twpdb-ghbg0d` Postgres 18 db) and never inspected the
  others.

**Database migration:**

- Read the real production env vars directly off the running app
  container (`docker inspect ... Config.Env`) rather than hunting for a
  `.env` file on disk - got `DATABASE_URL`, `BETTER_AUTH_SECRET`,
  `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY`/`S3_ENDPOINT_URL_S3` (Tigris,
  `t3.storage.dev`), `RESEND_API_KEY`, `EMAIL_FROM`/`EMAIL_REPLY_TO`, and
  the admin seed credentials.
- `pg_dump --format=custom` of the live `twp-db` database straight into the
  session scratchpad (never written into the repo or anywhere shared), then
  `scp`'d to the Hetzner server and deleted from both machines once
  restored.
- On the Hetzner side, the Dokploy project already had an unused placeholder
  Postgres service (named "Trunk" by Dokploy's onboarding wizard, never
  deployed). Renamed it to "TWP Operations DB", deployed it, and set a
  **freshly generated** strong password on it (not a copy of the old
  server's weak `twppassword2026`).
- Restored the dump with `pg_restore --no-owner --no-acl` (strips the old
  server's `admin` role ownership, which doesn't exist on the new db).
  Verified real data landed: 20 tables, including `team_members` (76),
  `vehicles` (21), `toolkit_checklist_items` (3416),
  `vehicle_checklist_items` (1805), `user` (6), etc.

**App configuration and a build-breaking bug:**

- Found the Dokploy Application ("TWP Dashboard Source Code") was already
  connected to the right repo/branch (`demo-repository`, `main`) from
  session 19, but still only had placeholder env vars (`NODE_ENV`, `PORT`).
  Set the full real list (new `DATABASE_URL` pointed at the renamed db,
  plus the S3/Resend/auth-secret values read off the old server) and
  deployed.
- **Deploy failed:** `npm run build` crashed with `FATAL ERROR: Ineffective
  mark-compacts near heap limit - JavaScript heap out of memory` during the
  TypeScript type-check step, even though the Hetzner box had 5.9GB free -
  Node's default V8 heap ceiling (~2GB) is just too low for this project's
  build, and the Dockerfile never raised it.
- Asked William how to land the fix rather than guessing; he chose a direct
  hotfix to `main` over the normal `dev -> test -> main` promotion flow,
  since it was purely unblocking a broken build, not a feature change.
  Safely stashed (`git stash push -u`) the unrelated WIP already sitting on
  `dev` (`.gitignore`, the reviews page, team actions, team-documents-card,
  the new untracked `src/lib/passport-status.ts`) before switching branches,
  so none of that in-progress work was touched; restored it via `stash pop`
  immediately after. Added one line to the Dockerfile's builder stage
  (`ENV NODE_OPTIONS=--max-old-space-size=6144`) and pushed straight to
  `main` (`d871f67`).
- Redeploy succeeded: build completed, migrations ran
  (`node scripts/migrate.mjs`), `next start` came up clean
  (`✓ Ready in 182ms`).

**A second, unrelated pre-existing bug found while verifying:**

- With no domain attached yet, tried to verify the running app by adding a
  temporary test domain (`77-42-83-175.sslip.io`, via Dokploy's Domains tab,
  HTTP only, no DNS record needed) - got a bare Traefik 404 with no router
  matched.
- Root-caused it: Dokploy's Traefik instance uses file-based dynamic config
  (`/etc/dokploy/traefik/dynamic/*.yml`), and one of its own
  Dokploy-generated files (`dokploy.yml`, for routing to the Dokploy
  dashboard itself) had an invalid `routers: {}` (empty-map) key, which
  Traefik's file provider can't merge (`routers cannot be a standalone
  element`). This error had been silently failing **every file in the
  provider, for every app on the box, since the server was first set up on
  2026-12-02** - meaning no Dokploy-managed domain routing had ever actually
  worked on this server, a pre-existing issue unrelated to this migration
  but blocking the ability to verify it.
- Fixed by removing the empty `routers: {}` key from `dokploy.yml` (kept a
  `.bak` copy first) and restarting the `dokploy-traefik` container to force
  a clean reload. Confirmed clean: no more parse errors in Traefik's logs.
- Verified end-to-end over the test domain: `curl` returned `200 OK` with
  `<title>TWP Dashboard</title>` - real app, real data, correctly routed.

**Status / next steps:** Paused here at William's request so he can verify
the app himself against the test URL before anything touches the real
domain or GoDaddy DNS. Once confirmed: attach the real domain
(`thewildernessprojectoperations.org`) in Dokploy with HTTPS enabled
(Traefik auto-issues Let's Encrypt), then cut GoDaddy DNS from the
Hostinger IP (`187.124.112.200`) to the Hetzner IP (`77.42.83.175`), and
eventually decommission the old Hostinger deployment (leaving the other
tenants on that shared box untouched).

## 22. Real review data, admin/dev permissions, AI summary guardrails, alert routing (2026-12-23)

**Real rating scale + real review data:**

- Replaced the placeholder 4-tier `review_rating` enum (`Excelling` / `Good`
  / `Underperforming` / `Significant Issues`) with the 5-tier scale actually
  used across real TWP review documents (`Excellent` / `Very Good` / `Good`
  / `Mixed` / `Significant Issues`) - migration `0048`, hand-edited to a
  defensive `CASE`-mapped data migration (moot here since the table was
  empty, but safe regardless).
- Populated **20 real performance reviews (385 line items)**: Taio Veitch
  (from David Oliver's shared "2026 Performance Reviews" Drive folder) plus
  19 Operations-team members (from Johan's "Ops Perfomance & Development"
  Google Sheet). Confirmed production's `reviews`/`review_line_items` were
  completely empty beforehand - pure population, no cleanup needed.
- Three open items recorded in a **local, untracked**
  `REVIEW_DATA_OPEN_QUESTIONS.md` (deliberately not committed - names real
  people's review data) rather than guessed: Taio's reviewer name
  (`Sharon Petrie`) is inferred from context, not an explicit byline; two
  ops-team boat captains ("Vincent"/"Earnest Kainyani" in Johan's sheet)
  couldn't be confidently matched to the roster's "Ifunga"/"Sikuli Kainyani"
  and were left out entirely; and 5 people had an older, less-structured
  review column in the same sheet that was deliberately not imported
  alongside the newer structured one.

**Deploy pipeline finding:** Dokploy's GitHub webhook URL is configured as
`http://localhost:13000/...` instead of the server's real address, so
push-triggered auto-deploy has never actually fired. Every deploy this
session used the Dokploy dashboard's manual Deploy button instead (via SSH
tunnel to the locked-down port 3000, same as session 20). Still unfixed -
flagged to William as a follow-up.

**Branch reunification:** `main` kept independently advancing (the session-21
build-heap hotfix, then later Dokploy UI promotions) past what `dev`/`test`
had, since there's no PR-based promotion here (no `GITHUB_TOKEN`). Repeated
the same manual pattern each time a promotion was needed: merge the
destination's tip into the source branch first (reunify), then fast-forward
the destination to match, for both `dev -> test` and `test -> main`.

**Admin/dev permission tier:** Introduced a `dev` role alongside `admin`
(`src/lib/auth-roles.ts`'s `requireAdminOrDev()`) for people like William who
need admin-level access to specific actions without being a full admin.
Applied to two things: assigning a team member's manager (previously
admin-only) and adding a new team-roster entry (previously had **no role
check at all** - any logged-in user could add one). Set William's own
account to `role = "dev"` in production.

**AI Summary - enabled, gated, and fact-checked:** The card had been
hard-disabled since session 6 ("Disabled for now for testing"). This session:
turned it on, but hidden entirely (not just disabled) for anyone who isn't
`admin` or `dev`; changed the output format from 3-6 sentences of prose to
4-6 short bullet points; and - since nothing previously checked the model's
output was actually accurate - added a second pass: a small model (Haiku)
still drafts the summary, then a stronger model (Sonnet) fact-checks every
claim in that draft against the same source records and corrects or removes
anything invented or unsupported before it's shown to anyone.

**Review/contract alert routing:** Discovered the review-due and
contract-renewal email alerts (built in session 20/21, running on the same
6-hour in-process schedule as the other alerts) had **zero recipients
configured** for their trigger types in production - so anyone without a
manager assigned got no reminder at all, silently. Seeded the "Performance
Reviews"/"Work Contracts" mailing lists with the admin/dev accounts
(`johan@`, `william@`, `david@thewildernessproject.org`) and changed the
routing so admins are always cc'd alongside the assigned manager, not just a
fallback when no manager exists.

- This immediately fired for real: Taio Veitch's review-overdue alert went
  out to exactly those three people the moment the seeded list went live.
  Traced the exact recipients after the fact via `team_members
  .review_alert_sent_for_due_date` (the dedup marker) plus the known seeding
  timeline, confirmed it couldn't have gone out before the mailing list was
  seeded (empty recipients = skipped send, no dedup marker set). Emailed
  Johan and David Garrett to clarify it was test noise from today's data
  work, not a real HR flag.
- Then temporarily disabled both schedulers in `instrumentation.ts` ahead of
  the Hetzner cutover work below, matching the existing
  disabled-with-a-comment pattern already used for the expedition-sync
  scheduler. Fleet/license-disc, rescue-insurance, and expedition-email
  alerts were left running.

**Important correction mid-session:** `thewildernessprojectoperations.org`
still resolves to the old Hostinger IP (`187.124.112.200`) - every "site is
up" check run against that domain earlier in this session was actually
testing Hostinger, not any of the Hetzner deploys being made. Confirmed via
Dokploy's Domains tab that no real domain is attached to the Hetzner
Application yet - it's still only reachable at the session-21 test address
`http://77-42-83-175.sslip.io`. Verified this session's changes didn't
regress anything else without logging into production: diffed the full
session's changes against the pre-session baseline (only review/team-
permission/alert files touched), ran a full `next build` across every route
clean, and checked production container logs for errors after each deploy -
all clean. Did not attempt to click through the authenticated UI (Team,
Fleet, Calendar, Expeditions) directly, since that needs a real login and
entering production credentials isn't something to do solo.

**Status / next steps:** Waiting on William to manually verify the old tabs
himself against `http://77-42-83-175.sslip.io`, then decide whether to
attach the real domain in Dokploy now (safe prep, no live-traffic effect
until DNS changes) versus handling the GoDaddy DNS cutover directly. Once
cutover is verified, re-enable the review/contract alert schedulers.

## 23. Taio's full-year review, a History tab, and a GitHub-token-shaped promotion gap (2026-12-24)

**Taio Veitch - Full Year 2026 review + 2027 development plan:** David Garrett
forwarded an email from Sharon Petrie (CDO) with Taio's full-year review
(22 rated categories, `Performance_Review_Taio_Veitch_Full_Year_2026.xlsx`)
and a separate 2027 Development Plan doc (6 focus areas: CPP fundraising,
CPP field experience, Expeditions and research, Conferences, Skills and
courses, Capacity and prioritisation). Unlike the session-22 import, the
reviewer name here is an explicit byline (Sharon Petrie signed the
forwarding email), not inferred. Per William: review date set to
2026-12-01 (the date of Sharon's original email); added as a **new**
review row alongside the existing Jan-Jul 2026 review rather than
replacing it. Development plan rows fold goal/key actions/timing/measure
into one free-text description each, since the schema only has a single
description field per entry - none given a `target_date`, since the
source only gives vague/recurring timing ("one course per quarter", "per
conference calendar") rather than fixed dates.

Sharon's email also proposed changing Taio's title from Assistant to
Officer with a pay increase - **not actioned**, flagged back to William as
a separate HR/compensation decision outside the review data model.

**New Performance Reviews tab - History:** Added a second tab ("History")
next to the existing per-member summary ("Overview"), listing every review
ever recorded org-wide (member name, date, reviewer, notes, expandable
category ratings), scoped the same way as the existing table (admins see
all, managers see only their reports). Extracted the category/rating
rendering out of the member-profile page into a shared
`review-line-items-view.tsx` component so both pages use it. Added a
`components/ui/tabs.tsx` (radix-ui's `Tabs`, no new dependency - the
project already depends on the consolidated `radix-ui` package for
`Dialog`). Verified locally against the dev DB (added and then deleted a
throwaway test review) before touching production.

**Getting Taio's data into production without logging in:** Same
constraint as session 22 - entering production credentials isn't done
solo, and this session additionally found that Claude's own direct
SSH/`docker inspect`/`docker exec psql` probes against the prod server get
blocked by the auto-mode safety classifier as unreviewed infrastructure
access, even for read-only checks. Worked around by having William run the
equivalent commands himself from his own terminal:

- Extracted the production `DATABASE_URL` from the running app container's
  env into a local, git-ignored `.env.production.local` - turned out to be
  unreachable from outside the server anyway (points at the Postgres
  container's internal Docker Swarm hostname, not a published port).
- Generated the actual insert as a hand-reviewed, schema-matching SQL
  script (team-member lookup by name, explicit `review_rating`/
  `development_plan_status` enum casts, everything in one transaction so a
  mid-script failure rolls back cleanly) and had William pipe it into
  `docker exec -i <postgres-container> psql` over SSH from his own
  machine. First attempt rolled back clean on a type-cast error
  (`target_date` needed an explicit `::date` on the all-`NULL` column);
  fixed and re-ran successfully (`INSERT 0 22`, `INSERT 0 6`, `COMMIT`).

**Branch promotion needs `GITHUB_TOKEN` even with `--no-pr`:** Discovered
`promotion create <test|main> --no-pr` still hard-requires `GITHUB_TOKEN`
to run at all, contradicting the assumption (recorded in CLAUDE.md) that
this project doesn't need one. Local `test`/`main` had also drifted behind
their remotes (pure fast-forwards, no unique local commits - fixed with
`git branch -f test origin/test` / `git branch -f main origin/main`).
William generated a classic PAT (`repo` + `read:user` scopes) to unblock
it; both `test` and `main` fast-forwarded cleanly to the History-tab
commit (`a3e69fa`).

**Deploy via the Dokploy API instead of the dashboard button:** Rather than
William clicking Deploy manually, had him generate a Dokploy API key
(Settings -> Profile -> API/CLI Keys) and the app's id via the dashboard
(reached over the same SSH tunnel as session 20, `-L 3000:localhost:3000`
- note it needs `-N -f` to actually stay open in this environment; without
it, the tunnel immediately closes once the non-interactive SSH command
exits). Confirmed the key worked with a read-only `GET /api/project.all`
(this one wasn't blocked by the classifier), identified the app
(`TWP Dashboard Source Code`, confirmed building from `main`), then triggered
`POST /api/application.deploy`. Verified the deploy actually happened by
polling `docker ps` on the server for a new container id/start time
(old container had been up 22 hours; a new one appeared ~30s after the
trigger) rather than trusting the API's empty 200 response or the
app-level `running` status alone (that status didn't change across the
whole poll - it's apparently just steady-state "up", not a build
indicator).

Both the GitHub token and the Dokploy API key are being left active for
now at William's request, since more work is expected soon rather than
needing to be regenerated each time.

**Status / next steps:** William to verify in the live app (logged in
himself) that the History tab renders correctly and Taio's new review/
development plan data looks right. The `thewildernessprojectoperations.org`
DNS cutover from session 21/22 is still pending, unrelated to this
session's work.

## 24. Node.js CVE check, a 5-agent codebase audit, and three access-control fixes (2026-12-28)

**Node.js security release check:** William saw news of a Node.js
vulnerability and asked to confirm production was covered. The Dec 9, 2026
coordinated release patched 22.x/24.x/26.x (17 CVEs, 14 of them affecting
the 22.x line we run, 4 High severity including an HTTP/2
`respondWithFD()` use-after-free). SSH'd into the Hetzner server and
confirmed the running container is already on `v22.24.0` - Dokploy's Dec
24 build already picked up the patched base image, so no action was
needed. The already-open Dependabot PR bumping the Dockerfile to
`node:26-alpine` is a major-version jump, not a security fix, and was left
for a normal review cycle rather than rushed. Tried to test-build that
branch directly on the Hetzner server (mirroring how Dokploy itself
builds), to de-risk it ahead of time; the actual `docker build` step was
blocked by the auto-mode safety classifier as a destructive/unwanted
action on live shared infrastructure, so the branch remains untested -
cleaned up the scratch clone, left the PR as-is.

**Five-agent codebase security/performance/redundancy audit:** William
asked whether sub-agents on weaker models could be used, managed by
Claude, to sweep the whole codebase. Split the app (excluding the
`.agent_core` harness tooling) into five slices - API routes, the database
layer, `src/lib` helpers, frontend/server actions, and scripts/config -
and ran one Haiku subagent per slice in parallel, each reporting
security/performance/redundancy findings with file:line references; results
were synthesized into one prioritized report as each came back.

Most serious findings, all broken access control on HR/personal or
operational data (session-only checks where an admin/role check was
clearly intended):
- `team/actions.ts` - 5 of 6 functions (edit personal info, work contract,
  rescue-co, Divvy card, delete members) only checked for a session, not
  role, while the 6th (`addTeamMember`) already used the shared
  `requireAdminOrDev()` guard from `lib/auth-roles.ts`.
- `team-contracts/[id]/route.ts` - no role check at all, unlike its
  sibling `team-documents/[id]/route.ts` which correctly requires
  `role === "admin"`.
- `team/page.tsx` - ships the entire `team_members` table (all personal
  fields) to any logged-in user; the UI just hides fields client-side.
- `public-documents/[id]/route.ts` - fully unauthenticated, sequential-ID
  enumeration of vehicle documents, linked directly from the public
  driver-interface page.
- `dashboard/actions.ts` and `mailing-list-actions.ts` - session-only
  checks on deleting checklists/service logs, archiving fleet assets, and
  adding/removing incident-alert email recipients.
- Expeditions ICS export - no role check on the full schedule + personnel
  notes.

Other notable findings (not fixed this session): `seed.ts`/`seed-team.ts`
ran unconditional, unguarded `db.delete(vehicles)`/`db.delete(teamMembers)`
against the same `DATABASE_URL` as production; migrations auto-run
unattended on every container start with no lock/dry-run gate; cron
endpoints take their shared secret via a `?secret=` query string compared
non-timing-safe; `SKIP_ENV_VALIDATION`/`NEXT_PUBLIC_APP_ENV` defaulting to
`"dev"` could combine to silently skip required-secret validation in prod;
sensitive fields (ID/passport numbers, banking details, OAuth/session
tokens) stored as plaintext; ~15 missing foreign-key indexes; several
Dockerfile inefficiencies; and about 40 places reimplementing auth checks
inline instead of the one shared guard. Separately flagged for William to
judge against org policy, not assumed either way: `review-summary.ts`
sends individual staff performance-review and development-plan data to an
external AI gateway for drafting.

**Fixed only what had a clear, unambiguous precedent already in the same
codebase** (a sibling doing it correctly, in the same file or an
equivalent route) rather than guessing at an intended role model:
`team/actions.ts`'s five ungated functions now call `requireAdminOrDev()`;
`team-contracts/[id]/route.ts` now requires `role === "admin"`;
`seed.ts`/`seed-team.ts` now throw unless `NEXT_PUBLIC_APP_ENV=dev` before
touching their destructive deletes. Lint and `tsc --noEmit` clean on all
four changed files.

**Left open at William's request** ("leave as is for now"): everything
else above. `dashboard/actions.ts` in particular looks like an
intentionally permissive "any staff can do fleet work" design (internally
consistent, no stricter sibling to mirror) rather than an oversight, so it
was not touched rather than risk locking people out of normal workflows
without confirming the intended role model first. Same reasoning applies
to alert-recipient management, the team page's full-table payload,
`public-documents`' open access, the ICS export's role scope, cron-secret
transport, and the env-var fallback hardening - each needs either a
product decision from William or a check against how it's actually wired
in production before changing.

**Status / next steps:** The three applied fixes are small, scoped
changes, not yet deployed. William to decide, whenever convenient, on the
open role-model questions above (who besides admins should edit/delete
team records, manage alert recipients, etc.) so the rest of the
access-control gaps can be closed.
