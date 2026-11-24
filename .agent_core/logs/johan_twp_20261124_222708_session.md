---
created_at: '2026-11-24T22:27:08.167490'
username: johan_twp
---
Work Log - All driver app forms offline, trip history and trip picker, new Fleet Overview cards, trailer numbering, photos removed

## Overarching Goals

Continuation of the same day's session (the earlier log `johan_twp_20261124_200425_session.md` covers offline checklists, GPS location, mileage checks and the morning's data fixes). This part extended offline support to every driver app form, made GeoNames work properly for remote/border locations, reworked the Fleet Overview summary cards, added trip history per vehicle/trailer with a Post-Expedition trip picker so Pre/Post checklists pair up, numbered the trailers, and removed the unused vehicle photo feature. All deployed to production (`main` = `e79a8eb`).

## What Was Accomplished

### GeoNames nearest town (deployed, `76c38a2`)
User activated the GeoNames account (`Johan_TWP`, free web services enabled) and added `GEONAMES_USERNAME` to Dokploy. `lookupTown` now searches up to 300 km (free-tier max; the default radius found nothing in e.g. the Lower Zambezi) and also asks GeoNames for the position's own country: same country -> "Nokaneng, Botswana"; nearest town across a border -> "Zambia, near Chirundu (Zimbabwe)" (vehicle's country first, matters for IBDF/TIP). OpenStreetMap remains the fallback, then the country dropdown.

### All driver app forms offline (deployed, `e79a8eb`)
- Report Issue, Log Service, Log Tyres and IBDF/TIP/Carnet now go through the same outbox as checklists. Renamed `src/lib/checklist-outbox.ts` -> `driver-app-outbox.ts` and `checklist-outbox-status.tsx` -> `outbox-status.tsx` (`OutboxStatus`, plus `SavedOfflineNotice`). Records carry `endpoint` and `mileageField` (absent = checklist, so records queued by the first release still send). IndexedDB/store/sync-tag names unchanged for compatibility. `submitFormThroughOutbox()` tags a form with `clientSubmissionId`/`filledAt`.
- New stable endpoint `src/app/api/driver-app/[form]/route.ts` (report-issue, log-service, log-tyres, cross-border-document) calling the existing server actions; shared response contract in `src/lib/outbox-endpoint.ts` (200 / 422 validation message / 500 generic, duplicates = 200), also used by `/api/checklists`. Proxy exempts `api/driver-app`.
- Dedupe: new table `driver_app_submissions` (migration `0044`); `src/lib/client-submission.ts` has `submissionMeta` (moved from checklist actions), `isAlreadyRecorded` (checked before any upload/validation) and `claimSubmission` (inside each action's transaction; conflict -> `DuplicateSubmissionError` -> rollback -> reported as success). Issue/service/tyre logs use the phone's fill-in time.
- Banner: "N items waiting to send"; a rejected Log Service can have its mileage corrected and resent from the banner; other rejected forms show the message + Discard. The dashboard's Report Issue button still sends directly (online, no banner there).
- Robustness fix found in testing: one unreadable queued record used to abort the whole flush (and block everything behind it); now each record is sent independently (page and service worker).
- Tested end-to-end (Playwright, production build, scratch vehicle, cleaned up incl. S3): Log Service + IBDF via their dialogs, Log Tyres via the queue, duplicate recorded once, malformed record doesn't block. Report Issue not tested end-to-end (would email the Issues list) - user chose to treat it as covered by the shared code.

### Fleet Overview summary cards
Now: **Outstanding Issues** (same count as the Issues column badges), **Service Due Soon (<=3,000 km)** (`SERVICE_DUE_SOON_KM` exported from `fleet-badges.tsx`, shared with the orange Next Service badge - the service-due *email* stays at 2,500 km), **Service Overdue**, **Vehicles Currently on Expedition**, **Trailers Currently on Expedition**. Total Vehicles/Trailers and License Discs cards removed. Warning-type counts are green at zero (`summaryCountClassName`); expedition counts are neutral. The expedition cards open `on-expedition-dialog.tsx` listing registration, (towed by, for trailers), expedition (trip name), driver and since-date from the open Pre-Expedition checklist.

### Trip history and the trip picker
- `src/lib/open-trips.ts`: `assetsOnExpedition` (an asset is out when the latest checklist it appears on - trailers via `trailerId` - is Pre-Expedition) and `openTripsByVehicle` (Pre-Expedition trip names submitted since the vehicle's latest Post-Expedition, max 3).
- Clicking a vehicle's or trailer's registration opens `trip-history-dialog.tsx`: checklists grouped by trip name (case/space-insensitive), drivers, last recorded date, count - red under 2, green at 2+. Trailers use the checklists they were towed on (`checklistsByTrailer` in the dashboard page). Hover tooltip on vehicle registrations kept.
- Real data showed most past trips can't pair because drivers typed Pre/Post names differently. So the checklist form now puts Checklist Type before Trip Name, and a Post-Expedition picks its trip from the vehicle's open trips (with "Other trip" to type). Applies from now on; history unchanged.

### Vehicle photos removed
Photo dialog, upload/delete actions and `/api/vehicle-photos/[id]` deleted; table dropped (migration `0045`, run by the user after the deploy). No photos had ever been uploaded, so no data was lost. Checklist/issue/invoice photos are unaffected.

### Trailers
- Data (live DB): KJC409EC purpose -> "US canoes"; KJB975EC -> "US Canoes" (user's exact casing); trailers numbered 1-6 in id order (KDN662EC=1 ... KTM971EC=6), stored in the previously unused `callsign` column.
- Trailers table: frozen Registration column (same as vehicles) and a "No." column. Trailer labels elsewhere read "REG - Trailer N" (driver app dropdowns, checklist trailer picker).

## Key Files Affected

- New: `src/app/api/driver-app/[form]/route.ts`, `src/lib/client-submission.ts`, `src/lib/outbox-endpoint.ts`, `src/lib/open-trips.ts`, `src/components/trip-history-dialog.tsx`, `src/components/on-expedition-dialog.tsx`, migrations `0044_add_driver_app_submissions`, `0045_drop_vehicle_photos`.
- Renamed: `src/lib/driver-app-outbox.ts`, `src/components/outbox-status.tsx`.
- Deleted: `src/components/vehicle-photos-dialog.tsx`, `src/app/api/vehicle-photos/[id]/route.ts`.
- Changed: `src/app/driverinterface/actions.ts`, `src/app/checklist/actions.ts`, `src/app/checklist/page.tsx`, `src/app/checklist/location-actions.ts`, `src/app/api/checklists/route.ts`, `src/app/(protected)/dashboard/page.tsx`, `src/app/(protected)/dashboard/actions.ts`, `src/components/{report-issue,log-service,tyre-log,add-cross-border-document}-dialog.tsx`, `vehicle-checklist-form.tsx`, `vehicles-table.tsx`, `trailers-table.tsx`, `fleet-badges.tsx`, `driver-interface-menu.tsx`, `src/lib/fleet-alerts.ts`, `src/db/schema.ts`, `src/proxy.ts`, `public/sw.js`.

## Errors and Barriers

- `next build` once died with "Zone Allocation failed - process out of memory" while a typecheck ran in parallel with the dev server up; rerunning alone worked.
- PowerShell 5.1 mangles double quotes in arguments passed to native programs (`python -c`, `git commit -m`) - one commit message got split into pathspecs. Use the Edit tool, Python script files, and `git commit -F <file>` written with `UTF8Encoding($false)` (plain `Set-Content -Encoding utf8` adds a BOM - commit `76c38a2`'s subject starts with one).
- Playwright quirk: pages opened while `context.setOffline(true)` report `navigator.onLine === true`, so no `online` event fires on reconnect; the tests dispatch it manually. Also: passing an IndexedDB record out to Node and back strips its File objects.
- The auto-mode permission classifier blocked running migrations against the shared DB; the user ran `npx drizzle-kit migrate` each time (0043, 0044, 0045 all applied; 46 total).

## What Comes Next

- **Real-phone offline test** (Android + iPhone added to Home Screen): airplane mode -> checklist, Log Service, Log Tyres, IBDF/TIP/Carnet, Report Issue -> back online -> all arrive. Not yet done; Android background sync is untested.
- Each driver must open the driver app once with signal after this deploy so the new version is cached.
- **KDJ346EC** shows as "on expedition" because it has never had a Post-Expedition checklist; a trailer also stays "out" if the Post checklist didn't tick "Towing a trailer?". Worth checking with the user/drivers.
- **Refactor**: `src/components/vehicle-checklist-form.tsx` is ~1,050 lines (guideline 500) - split the step screens into their own files in a follow-up.
- Older trips keep mismatched Pre/Post names (red 1s in Trip History); only new Post checklists pair automatically.
- Still open from earlier: KKV268EC shows overdue by ~3,846 km with no recent service on record.
