import { readFileSync } from "node:fs";
import { upsertExpeditionsFromRows } from "@/lib/expedition-sync";
import type { PlanRow } from "@/lib/expedition-sheet";
import { parseCSV, cell } from "./lib/csv";

// One-off import for the "2027 Expeditions Plan" tab (Google Sheets: File >
// Download > Comma-separated values). This tab's layout is NOT the same as
// the 2026 one (see import-expeditions-csv.ts): no real expedition codes yet,
// a single combined "Prioroty" column instead of separate Status/Priority
// Ranking, and none of the extra descriptive columns (seasonality, water
// reliability, feasible/optimal period, river habitat, wildlife rating,
// justification, strategic reason). The "Expedition Code" column here
// actually holds a YES/NO/MAYBE confirmation flag, not a code - mapped to
// `status` instead, leaving `code` null until real codes are assigned.
//
// Uses upsertExpeditionsFromRows (not syncExpeditionsFromRows) deliberately:
// this import only ever covers 2027 rows, so a "delete what's missing" sync
// would wipe out every other year's expeditions. sourceRowKey is prefixed
// "2027_" so it can never collide with the 2026 sheet's "row_N" keys. Safe
// to re-run against an updated export of the same tab - rows upsert by key.
const PLAN_COLUMNS = {
  BASIN: 2,
  RIVER: 3,
  PRIORITY_RANKING: 4,
  CONFIRMATION_STATUS: 5,
  CATEGORY: 6,
  COUNTRY: 7,
  ESTIMATED_DISTANCE: 8,
  MAX_ALLOCATED_DAYS: 9,
  PERMITS_PERMISSIONS: 10,
  PREP_PACK_DAYS: 11,
  EXPEDITION_START: 12,
  EXPEDITION_END: 13,
  RIVER_RECCE_DOCUMENTS: 14,
  WATERCRAFT: 15,
  STORYTELLING_IMPORTANCE: 32,
} as const;

const PERSONNEL_COLUMNS: Array<[number, string]> = [
  [16, "Expedition Lead"], [17, "Expedition Lead 2"], [18, "Research Lead"],
  [19, "Researcher 2"], [20, "Researcher 3"], [21, "Student Participant"],
  [22, "Captain/CM 1"], [23, "Captain/CM 2"], [24, "Captain/CM 3"], [25, "Captain/CM 4"], [26, "Captain/CM 5"],
  [27, "Land Support Lead"], [28, "Land Support 2"], [29, "Land Support 3"],
  [30, "Storyteller 1"], [31, "Storyteller 2"],
];

// Same "DD/MM" (no year) convention as the 2026 export - the whole tab is
// implicitly one calendar year.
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
  const year = Number(process.argv[3] ?? "2027");
  if (!filePath) {
    console.error("Usage: tsx scripts/import-expeditions-2027-csv.ts <path-to-csv> [year]");
    process.exit(1);
  }

  const rows = parseCSV(readFileSync(filePath, "utf-8")).filter((r) => r.length > 1 || r[0] !== "");
  const dataRows = rows.slice(1); // drop header row

  const planRows: PlanRow[] = [];
  let skippedNoIdentity = 0;
  let skippedBadDate = 0;
  let skippedEndBeforeStart = 0;

  dataRows.forEach((row, i) => {
    const sheetRowNumber = i + 2; // matches the sheet's own row numbering
    const river = cell(row, PLAN_COLUMNS.RIVER);
    const startDate = toISODate(cell(row, PLAN_COLUMNS.EXPEDITION_START), year);
    const endDate = toISODate(cell(row, PLAN_COLUMNS.EXPEDITION_END), year);

    if (!river) {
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
      sourceRowKey: `2027_row_${sheetRowNumber}`,
      code: null,
      river: river || null,
      basin: cell(row, PLAN_COLUMNS.BASIN) || null,
      startDate,
      endDate,
      personnel,
      category: cell(row, PLAN_COLUMNS.CATEGORY) || null,
      country: cell(row, PLAN_COLUMNS.COUNTRY) || null,
      status: cell(row, PLAN_COLUMNS.CONFIRMATION_STATUS) || null,
      priorityRanking: cell(row, PLAN_COLUMNS.PRIORITY_RANKING) || null,
      estimatedDistance: cell(row, PLAN_COLUMNS.ESTIMATED_DISTANCE) || null,
      typicalSeasonality: null,
      waterReliability: null,
      feasiblePeriod: null,
      optimalPeriod: null,
      riverHabitat: null,
      watercraft: cell(row, PLAN_COLUMNS.WATERCRAFT) || null,
      wildlifeRating: null,
      maxAllocatedDays: toIntOrNull(cell(row, PLAN_COLUMNS.MAX_ALLOCATED_DAYS)),
      permitsPermissions: toBoolOrNull(cell(row, PLAN_COLUMNS.PERMITS_PERMISSIONS)),
      prepPackDays: toIntOrNull(cell(row, PLAN_COLUMNS.PREP_PACK_DAYS)),
      riverJustification: null,
      strategicReason: null,
      riverRecceDocuments: cell(row, PLAN_COLUMNS.RIVER_RECCE_DOCUMENTS) || null,
      storytellingImportance: cell(row, PLAN_COLUMNS.STORYTELLING_IMPORTANCE) || null,
    });
  });

  console.log(
    `Parsed ${planRows.length} expedition rows (skipped: ${skippedNoIdentity} no river, ${skippedBadDate} bad/missing date, ${skippedEndBeforeStart} end-before-start).`
  );

  const result = await upsertExpeditionsFromRows(planRows);
  console.log(`Upserted ${result.synced} expeditions (2026 and any other years' expeditions are untouched).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
