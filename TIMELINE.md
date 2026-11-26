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

## Still open

- **Getting this branch to `main`**: `feature/expedition-calendar` and `dev`
  have diverged - `dev` carries ~11 unrelated Fleet/driver-app commits this
  branch doesn't have, and this branch has commits `dev` doesn't have. The
  project's documented "deploy" shortcut (merge `dev` into `test`, then
  `test` into `main`) only ever sources from the literal `dev` branch, so
  running it as-is would promote dev's fleet/driver-app work and **not**
  anything built on this branch. Also, that shortcut's own command
  (`merge into <target> <source>`) isn't an actual subcommand of the
  installed harness (`main.py --help` lists only `promotion`, `pr`, `sync`,
  etc. - no `merge`), so it's unclear whether that part of CLAUDE.md is
  stale. Needs a decision: merge this branch into `dev` first and then run
  the real `promotion create` flow, or something else.
- The post-expedition feedback-form link (see above).
- The 5 fictional demo team members and demo admin/manager accounts still
  need to come out before this goes live for real.
