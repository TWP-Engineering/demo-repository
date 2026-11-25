---
created_at: '2026-11-25T13:35:42.736920'
username: johan_twp
---
Work Log - Park button, editable checklist trip details, health check

## Overarching Goals

Make the Fleet Overview's "Vehicles/Trailers Currently on Expedition" cards accurate. They were showing vehicles as still out because drivers sometimes never submit a Post-Expedition checklist, or typed the wrong type or trip name. Johan also asked for an overall health, security and performance check of the dashboards.

## What Was Accomplished

### Editable checklist first-page details
- In a vehicle's Checklist History, expanding a checklist now shows an editor for **Checklist Type** (Pre/Post-Expedition) and **Trip Name**.
- The trip name field has a datalist of that vehicle's existing trip names.
- New server action `updateChecklistDetails(checklistId, { checklistType, tripName })`. It requires a session, validates against `checklistTypeEnum`, and caps the trip name at 200 characters.

### Park button (deployed)
- Each row in the "Vehicles Currently on Expedition" and "Trailers Currently on Expedition" dialogs now has a **Park** button.
- Parking sets the new `vehicles.parked_at` timestamp (trailers are rows in `vehicles` too).
- `assetsOnExpedition(rows, parkedAtById)` in `src/lib/open-trips.ts` excludes an asset when `parkedAt >= latestPre.submittedAt`:
  ```ts
  return row.checklistType === "Pre-Expedition" && !(parkedAt && parkedAt >= row.submittedAt);
  ```
- A new Pre-Expedition checklist puts the asset back on expedition automatically, so there is no "unpark" step.
- Parking does not close the trip. Trip History still shows it as open, and the Post-Expedition trip picker still offers it.
- Migration `0046_add_vehicle_parked_at.sql` (`ALTER TABLE "vehicles" ADD COLUMN "parked_at" timestamp;`) was applied by Johan with `npx drizzle-kit migrate`.

### Deploy
- Committed as `1f5bdcc`, then promoted dev → test → main with direct no-PR promotion.
- Dokploy built it successfully (about 6+ minutes, which is normal). Johan confirmed the Park button is live.

### Health / security / performance check (report only, no code changed)
- Typecheck passes.
- ESLint: 2 `prefer-const` errors in `src/db/seed.ts` only (`dd`, `mm` on line 30).
- Database is about 10 MB; the largest tables are `toolkit_checklist_items` (about 3,360 rows) and `vehicle_checklist_items` (about 1,780).
- Findings are listed under What Comes Next.

## Key Files Affected

- `src/db/schema.ts`: added `parkedAt: timestamp('parked_at')` to `vehicles`.
- `drizzle/migrations/0046_add_vehicle_parked_at.sql`, `meta/0046_snapshot.json`, `meta/_journal.json`: the new migration.
- `src/lib/open-trips.ts`: `assetsOnExpedition` takes an optional `parkedAtById: Map<number, Date>`.
- `src/app/(protected)/dashboard/actions.ts`: new `parkFleetAsset(vehicleId)` and `updateChecklistDetails(...)`.
- `src/app/(protected)/dashboard/page.tsx`: builds `parkedAtById` from the fleet and passes it in; on-expedition entries now carry `assetId`.
- `src/components/on-expedition-dialog.tsx`: `OnExpeditionEntry.assetId`, plus a `ParkButton` column (useTransition → `parkFleetAsset` → `router.refresh()`; shows "Retry" on failure).
- `src/components/edit-checklist-details.tsx` (new): Pre/Post select, trip input with datalist, and Save.
- `src/components/checklist-history-dialog.tsx`: renders `EditChecklistDetails` in the expanded checklist and passes the `tripSuggestions` prop.

## Errors and Barriers

- The auto-mode classifier blocked commit/push until Johan explicitly said "deploy". It also blocks running migrations against the shared database, so Johan runs `npx drizzle-kit migrate` himself.
- `npx tsc` ran out of memory because the machine had little free RAM. Running `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json` directly worked.

## What Comes Next

Health-check findings. Johan explicitly chose to **leave #1 and #2 for now**; don't start them without asking.

1. **High, security:** `updateTeamMemberPersonalInfo` and `addTeamMember` in `src/app/(protected)/team/actions.ts` have no session check. Every other action has one. `proxy.ts` only checks that a session cookie exists, not that it is valid, so these HR-data actions are effectively unauthenticated.
2. **Low, security:** `generateTemporaryPassword` in `src/app/(protected)/team-actions.ts` uses `Math.random`; it should use `crypto.randomInt`.
3. **High, dependencies:** `npm audit` reports critical Next.js advisories against 16.2.10 (fixed in 16.4.6+, including a proxy bypass). zod, better-auth, sharp, postcss and nanoid also have fixes available. Upgrade, then test on dev before deploying.
4. **Medium:** the public driver app and checklist endpoints (`/api/checklists`, `/api/driver-app/[form]` and the server actions) accept any file type and size, with no rate limit. Restrict uploads to images and PDFs, and cap size and count.
5. **Medium:** no security headers (frame-ancestors / X-Frame-Options, HSTS) in `next.config.ts`.
6. **Low:** the cron secret is passed as a URL query parameter (`/api/cron/fleet-alerts?secret=`); a header would be safer. Consider a `noindex` for `/driverinterface` and `/checklist`.
7. **Performance:**
   - The dashboard loads 13 full tables, including all checklist items, on every request and sends them to the client. Lazy-load the checklist history per vehicle.
   - The driver app loads every checklist and item just to compute flags; send only the open flags.
   - Add indexes on the `vehicle_id`/`checklist_id` foreign keys once queries become targeted.
8. **Housekeeping:**
   - `vehicle-checklist-form.tsx` (1,052 lines), `team-table.tsx` (703) and `dashboard/actions.ts` (680) exceed the 500-line guideline.
   - Fix the 2 lint errors in `src/db/seed.ts`.
9. **Carry-over:**
   - Real-phone offline test of the driver app.
   - Each driver should open the driver app once with signal so it gets cached.
   - KKV268EC shows service overdue.
   - Johan to park vehicles that are back without a Post checklist (likely KDJ346EC "Vaal river" and KMJ197EC "Orange River Source").
