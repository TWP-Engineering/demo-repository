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
  EXPEDITION_START: 19,
  EXPEDITION_END: 20,
} as const;

const PERSONNEL_COLUMNS: Array<[number, string]> = [
  [26, "Expedition Lead"], [27, "Expedition Lead 2"], [28, "Research Lead"],
  [29, "Researcher 2"], [30, "Researcher 3"],
  [32, "Captain/CM 1"], [33, "Captain/CM 2"], [34, "Captain/CM 3"], [35, "Captain/CM 4"], [36, "Captain/CM 5"],
  [37, "Land Support Lead"], [38, "Land Support 2"], [39, "Land Support 3"], [40, "Land Support 4"],
  [41, "Storyteller 1"], [42, "Storyteller 2"], [43, "Storyteller 3"],
];

const LAST_COLUMN_LETTER = "AQ"; // column 43, the last personnel column above

export type PlanRow = {
  sourceRowKey: string;
  code: string | null;
  river: string | null;
  basin: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  personnel: Array<{ role: string; name: string }>;
};

function cell(row: unknown[], column1Indexed: number): string {
  return String(row[column1Indexed - 1] ?? "").trim();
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
    });
  });

  return result;
}
