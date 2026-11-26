import "server-only";
import { google } from "googleapis";
import { serverEnv } from "@/env/server";

// Mirrors the TWP_Engineering repo's expedition-calendar/Config.gs
// PLAN_COLUMNS / PERSONNEL_COLUMNS exactly (1-indexed, matching the real
// "2026 Expeditions Plan" layout). Keep in sync if the sheet's columns change.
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

const LAST_COLUMN_LETTER = "AR"; // column 44 (Storytelling Importance), the last column read above

export type PlanRow = {
  sourceRowKey: string;
  code: string | null;
  river: string | null;
  basin: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  personnel: Array<{ role: string; name: string }>;

  // Rest of the sheet's columns - kept as free text (the sheet itself isn't
  // consistently formatted) except the two always-numeric day counts and the
  // TRUE/FALSE permits column.
  category: string | null;
  country: string | null;
  status: string | null;
  priorityRanking: string | null;
  estimatedDistance: string | null;
  typicalSeasonality: string | null;
  waterReliability: string | null;
  feasiblePeriod: string | null;
  optimalPeriod: string | null;
  riverHabitat: string | null;
  watercraft: string | null;
  wildlifeRating: string | null;
  maxAllocatedDays: number | null;
  permitsPermissions: boolean | null;
  prepPackDays: number | null;
  riverJustification: string | null;
  strategicReason: string | null;
  riverRecceDocuments: string | null;
  storytellingImportance: string | null;
};

function cell(row: unknown[], column1Indexed: number): string {
  return String(row[column1Indexed - 1] ?? "").trim();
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

const SHEETS_EPOCH_UTC_MS = Date.UTC(1899, 11, 30);

/**
 * Converts a Sheets date serial number to an ISO date string. Deliberately
 * NOT parsing a locale-formatted date string here: TWP's sheet locale likely
 * renders dates as DD/MM/YYYY, which JS's `Date` constructor misreads as
 * MM/DD/YYYY (or fails outright) - the raw serial number sidesteps that.
 */
function toISODate(rawValue: unknown): string | null {
  if (typeof rawValue !== "number" || Number.isNaN(rawValue)) return null;
  const ms = SHEETS_EPOCH_UTC_MS + Math.round(rawValue) * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export async function fetchPlanRows(): Promise<PlanRow[]> {
  const email = serverEnv.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = serverEnv.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  const spreadsheetId = serverEnv.EXPEDITIONS_SHEET_ID;
  if (!email || !key || !spreadsheetId) {
    throw new Error("Expedition sync is not configured (missing GOOGLE_SERVICE_ACCOUNT_* or EXPEDITIONS_SHEET_ID)");
  }

  const auth = new google.auth.JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
  const sheets = google.sheets({ version: "v4", auth });

  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${serverEnv.EXPEDITIONS_SHEET_TAB_NAME}'!A2:${LAST_COLUMN_LETTER}`,
    // Default dateTimeRenderOption (SERIAL_NUMBER) + UNFORMATTED_VALUE gives
    // raw numeric serials for date cells, sidestepping sheet-locale parsing.
    valueRenderOption: "UNFORMATTED_VALUE",
  });

  const rows = data.values ?? [];
  const result: PlanRow[] = [];

  rows.forEach((row, i) => {
    const sheetRowNumber = i + 2; // range starts at row 2
    const river = cell(row, PLAN_COLUMNS.RIVER);
    const code = cell(row, PLAN_COLUMNS.EXPEDITION_CODE);
    const startDate = toISODate(row[PLAN_COLUMNS.EXPEDITION_START - 1]);
    const endDate = toISODate(row[PLAN_COLUMNS.EXPEDITION_END - 1]);

    if (!startDate || !endDate || (!river && !code)) return; // matches skip logic in CalendarSync.gs
    if (endDate < startDate) return;

    const personnel = PERSONNEL_COLUMNS
      .map(([col, role]) => ({ role, name: cell(row, col) }))
      .filter((p) => p.name);

    result.push({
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

  return result;
}
