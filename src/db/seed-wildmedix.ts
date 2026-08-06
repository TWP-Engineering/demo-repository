import * as dotenv from "dotenv";
dotenv.config({ path: ".env" });

import * as xlsx from "xlsx";
import * as path from "path";

const SPREADSHEET_PATH = path.join(process.cwd(), "Spreadsheets", "TWP Team List.xlsx");
const SHEET_NAME = "Wildmedix First Aid";

// Maps the sheet's "Participant" name (as written in the spreadsheet, which
// uses nicknames/initials inconsistently) to the matching team_members.id -
// resolved by hand against the current team roster rather than fuzzy-matched
// at runtime, since a wrong automatic match would misattribute someone
// else's course date.
const PARTICIPANT_TO_MEMBER_ID: Record<string, number> = {
  "Josiah Nowake": 23,
  "Kim von Brandis": 18,
  "Tyrel Flugel": 42,
  "Gareth Fee": 26,
  "Stephen Mbewe": 45,
  "Kira-Lee Courtaillac": 51,
  "Albert van Eeden": 24,
  "Lauren Searle": 50,
  "James Kydd": 11,
  "Sabine Henry": 47,
  "Matt Dooley": 49,
  "Johan VDW": 22,
  "Mike Ross": 46,
  "Rainer von Brandis": 41,
  "Kyle Gordon": 25,
  "Tiaan Mare": 30,
};

// Rows skipped deliberately:
// - "Maans Booysen" has no match in the current team roster.
// - "Joe Cutler" has a "?" refresher due date (unknown).
// - Casper Du Plessis / Benard Chongo / Lars Diekmann / Aquila Erskine /
//   Matt Sousa have "Course completed" = "no", so there's no real refresher
//   due date yet - the sheet's date in that row is their scheduled course,
//   not a refresher deadline.
// - Everyone under the "New to add to course" / "New participants" sections
//   has no course data yet.

function lastDayOfMonth(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);
}

function monthYearTextToLastDay(monthYear: string): string | null {
  const parsed = new Date(`01 ${monthYear}`);
  if (Number.isNaN(parsed.getTime())) return null;
  return lastDayOfMonth(parsed.getFullYear(), parsed.getMonth());
}

// "Course refresher due" cells are a mix of plain text ("Jan 2027") and real
// Excel date cells (serial day-count numbers) depending on how each row was
// entered - handle both, normalizing to the last day of the due month.
function excelSerialToLastDayOfMonth(serial: number): string {
  const ms = Math.round((serial - 25569) * 86400 * 1000);
  const asDate = new Date(ms);
  return lastDayOfMonth(asDate.getUTCFullYear(), asDate.getUTCMonth());
}

async function importWildmedix() {
  const { db } = await import("./index");
  const { teamMembers } = await import("./schema");
  const { eq } = await import("drizzle-orm");

  const wb = xlsx.readFile(SPREADSHEET_PATH);
  const sheet = wb.Sheets[SHEET_NAME];
  const rows: unknown[][] = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: null });

  let updated = 0;
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;

    const participant = typeof row[0] === "string" ? row[0].trim() : null;
    const completed = typeof row[3] === "string" ? row[3].trim().toLowerCase() : null;
    const rawDue = row[5];

    if (!participant || completed !== "yes" || rawDue == null) continue;
    if (typeof rawDue === "string" && rawDue.trim() === "?") continue;

    const memberId = PARTICIPANT_TO_MEMBER_ID[participant];
    if (!memberId) {
      console.warn(`[CHECK] No team member match for "${participant}" - skipped.`);
      skipped++;
      continue;
    }

    const dueDate =
      typeof rawDue === "number"
        ? excelSerialToLastDayOfMonth(rawDue)
        : typeof rawDue === "string"
          ? monthYearTextToLastDay(rawDue.trim())
          : null;
    if (!dueDate) {
      console.warn(`[CHECK] Could not parse due date "${rawDue}" for "${participant}" - skipped.`);
      skipped++;
      continue;
    }

    await db
      .update(teamMembers)
      .set({ wildmedixRefresherDueDate: dueDate, updatedAt: new Date() })
      .where(eq(teamMembers.id, memberId));
    updated++;
  }

  console.log(`Updated ${updated} team member(s), skipped ${skipped}.`);
  process.exit(0);
}

importWildmedix().catch((err) => {
  console.error(err);
  process.exit(1);
});
