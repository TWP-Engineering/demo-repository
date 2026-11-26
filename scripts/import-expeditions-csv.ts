import { readFileSync } from "node:fs";
import { syncExpeditionsFromRows } from "@/lib/expedition-sync";
import type { PlanRow } from "@/lib/expedition-sheet";
import { parseCSV, cell } from "./lib/csv";

// Mirrors expedition-sheet.ts's PLAN_COLUMNS/PERSONNEL_COLUMNS exactly - for
// a one-off backfill from a CSV export of the "2026 Expeditions Plan" tab
// (Google Sheets: File > Download > Comma-separated values), when live
// Google Sheets API credentials aren't configured yet. Safe to re-run: rows
// are upserted by sheet row number the same way the live sync does, so
// re-running against an updated export of the same tab just updates them.
const PLAN_COLUMNS = {
  BASIN: 1,
  RIVER: 2,
  EXPEDITION_CODE: 3,
  CATEGORY: 4,
  COUNTRY: 5,
  STATUS: 6,
  PRIORITY_RANKING: 7,
  ESTIMATED_DISTANCE: 8,
  TYPICAL_SEASONALITY: 9,
  WATER_RELIABILITY: 10,
  FEASIBLE_PERIOD: 11,
  OPTIMAL_PERIOD: 12,
  RIVER_HABITAT: 13,
  WATERCRAFT: 14,
  WILDLIFE_RATING: 15,
  MAX_ALLOCATED_DAYS: 16,
  PERMITS_PERMISSIONS: 17,
  PREP_PACK_DAYS: 18,
  EXPEDITION_START: 19,
  EXPEDITION_END: 20,
  RIVER_JUSTIFICATION: 21,
  STRATEGIC_REASON: 22,
  RIVER_RECCE_DOCUMENTS: 23,
  STORYTELLING_IMPORTANCE: 44,
} as const;

const PERSONNEL_COLUMNS: Array<[number, string]> = [
  [26, "Expedition Lead"], [27, "Expedition Lead 2"], [28, "Research Lead"],
  [29, "Researcher 2"], [30, "Researcher 3"],
  [32, "Captain/CM 1"], [33, "Captain/CM 2"], [34, "Captain/CM 3"], [35, "Captain/CM 4"], [36, "Captain/CM 5"],
  [37, "Land Support Lead"], [38, "Land Support 2"], [39, "Land Support 3"], [40, "Land Support 4"],
  [41, "Storyteller 1"], [42, "Storyteller 2"], [43, "Storyteller 3"],
];

// The sheet's "Expedition Start"/"Expedition End" columns render as "DD/MM"
// with no year in a CSV export - the whole tab is implicitly one calendar
// year (e.g. "2026 Expeditions Plan"), passed in via the `year` arg.
function toISODate(raw: string, year: number): string | null {
  const match = raw.trim().match(/^(\d{1,2})\/(\d{1,2})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function toIntOrNull(value: string): number | null {
  if (!/^-?\d+$/.test(value)) return null;
  return Number(value);
}

function toBoolOrNull(value: string): boolean | null {
  if (value.toUpperCase() === "TRUE") return true;
  if (value.toUpperCase() === "FALSE") return false;
  return null;
}

async function main() {
  const filePath = process.argv[2];
  const year = Number(process.argv[3] ?? "2026");
  if (!filePath) {
    console.error("Usage: tsx scripts/import-expeditions-csv.ts <path-to-csv> [year]");
    process.exit(1);
  }

  const rows = parseCSV(readFileSync(filePath, "utf-8")).filter((r) => r.length > 1 || r[0] !== "");
  const dataRows = rows.slice(1); // drop header row

  const planRows: PlanRow[] = [];
  let skippedNoIdentity = 0;
  let skippedBadDate = 0;
  let skippedEndBeforeStart = 0;

  dataRows.forEach((row, i) => {
    const sheetRowNumber = i + 2; // matches the live sync's convention (range starts at row 2)
    const river = cell(row, PLAN_COLUMNS.RIVER);
    const code = cell(row, PLAN_COLUMNS.EXPEDITION_CODE);
    const startDate = toISODate(cell(row, PLAN_COLUMNS.EXPEDITION_START), year);
    const endDate = toISODate(cell(row, PLAN_COLUMNS.EXPEDITION_END), year);

    if (!river && !code) {
      skippedNoIdentity++;
      return;
    }
    if (!startDate || !endDate) {
      skippedBadDate++;
      return;
    }
    if (endDate < startDate) {
      skippedEndBeforeStart++;
      return;
    }

    const personnel = PERSONNEL_COLUMNS.map(([col, role]) => ({ role, name: cell(row, col) })).filter((p) => p.name);

    planRows.push({
      sourceRowKey: `row_${sheetRowNumber}`,
      code: code || null,
      river: river || null,
      basin: cell(row, PLAN_COLUMNS.BASIN) || null,
      startDate,
      endDate,
      personnel,
      category: cell(row, PLAN_COLUMNS.CATEGORY) || null,
      country: cell(row, PLAN_COLUMNS.COUNTRY) || null,
      status: cell(row, PLAN_COLUMNS.STATUS) || null,
      priorityRanking: cell(row, PLAN_COLUMNS.PRIORITY_RANKING) || null,
      estimatedDistance: cell(row, PLAN_COLUMNS.ESTIMATED_DISTANCE) || null,
      typicalSeasonality: cell(row, PLAN_COLUMNS.TYPICAL_SEASONALITY) || null,
      waterReliability: cell(row, PLAN_COLUMNS.WATER_RELIABILITY) || null,
      feasiblePeriod: cell(row, PLAN_COLUMNS.FEASIBLE_PERIOD) || null,
      optimalPeriod: cell(row, PLAN_COLUMNS.OPTIMAL_PERIOD) || null,
      riverHabitat: cell(row, PLAN_COLUMNS.RIVER_HABITAT) || null,
      watercraft: cell(row, PLAN_COLUMNS.WATERCRAFT) || null,
      wildlifeRating: cell(row, PLAN_COLUMNS.WILDLIFE_RATING) || null,
      maxAllocatedDays: toIntOrNull(cell(row, PLAN_COLUMNS.MAX_ALLOCATED_DAYS)),
      permitsPermissions: toBoolOrNull(cell(row, PLAN_COLUMNS.PERMITS_PERMISSIONS)),
      prepPackDays: toIntOrNull(cell(row, PLAN_COLUMNS.PREP_PACK_DAYS)),
      riverJustification: cell(row, PLAN_COLUMNS.RIVER_JUSTIFICATION) || null,
      strategicReason: cell(row, PLAN_COLUMNS.STRATEGIC_REASON) || null,
      riverRecceDocuments: cell(row, PLAN_COLUMNS.RIVER_RECCE_DOCUMENTS) || null,
      storytellingImportance: cell(row, PLAN_COLUMNS.STORYTELLING_IMPORTANCE) || null,
    });
  });

  console.log(
    `Parsed ${planRows.length} expedition rows (skipped: ${skippedNoIdentity} no river/code, ${skippedBadDate} bad/missing date, ${skippedEndBeforeStart} end-before-start).`
  );

  const result = await syncExpeditionsFromRows(planRows);
  console.log(`Synced ${result.synced} expeditions. Removed ${result.deleted} rows no longer present in this export.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
