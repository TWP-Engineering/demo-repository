import * as dotenv from "dotenv";
dotenv.config({ path: ".env" });

import * as xlsx from "xlsx";
import * as path from "path";

const SPREADSHEET_PATH = path.join(process.cwd(), "Spreadsheets", "TWP Team List.xlsx");
const SHEET_NAME = "Team database 2026";

// Section header rows in the sheet (e.g. "Management", "Removed") group
// members visually but aren't team members themselves - skip them, and skip
// every member listed under a section in this set entirely.
const SKIP_SECTIONS = new Set(["Removed"]);

function excelSerialToISODate(serial: number): string {
  const ms = Math.round((serial - 25569) * 86400 * 1000);
  return new Date(ms).toISOString().slice(0, 10);
}

function cleanText(raw: unknown): string | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

// IDENTITY #, PASSPORT #, and CONTACT KIN are mostly text but sometimes come
// through as numbers (Excel auto-typed a purely numeric cell) - round-trip
// through a plain integer string instead of JS's default float formatting.
function cleanNumericOrText(raw: unknown): string | null {
  if (raw == null) return null;
  if (typeof raw === "number") return Math.round(raw).toString();
  return cleanText(raw);
}

// DATE OF BIRTH / PASSPORT DATE OF ISSUE / PASSPORT EXPIRY are mostly
// DD/MM/YYYY text but sometimes real Excel date cells (serial numbers) -
// normalize the latter to match the former's display format.
function cleanDateLike(raw: unknown): string | null {
  if (raw == null) return null;
  if (typeof raw === "number") {
    const [y, m, d] = excelSerialToISODate(raw).split("-");
    return `${d}/${m}/${y}`;
  }
  return cleanText(raw);
}

async function importTeam() {
  const { db } = await import("./index");
  const { teamMembers } = await import("./schema");

  const wb = xlsx.readFile(SPREADSHEET_PATH);
  const sheet = wb.Sheets[SHEET_NAME];
  const rows: unknown[][] = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: null });

  const cleared = await db.delete(teamMembers).returning({ id: teamMembers.id });
  if (cleared.length > 0) {
    console.log(`Cleared ${cleared.length} existing team member row(s).`);
  }

  let currentSection: string | null = null;
  let imported = 0;
  let skippedRemoved = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;

    const name = row[1];
    const surname = row[2];
    const rest = row.slice(3, 20);
    const restAllNull = rest.every((v) => v == null);

    if (name != null && surname == null && restAllNull) {
      currentSection = String(name).trim();
      continue;
    }
    if (name == null && surname == null && restAllNull) continue;

    if (currentSection && SKIP_SECTIONS.has(currentSection)) {
      skippedRemoved++;
      continue;
    }

    const nameClean = cleanText(name);
    const surnameClean = cleanText(surname);
    if (!nameClean || !surnameClean) {
      console.warn(`[CHECK] Row ${i + 1} missing name/surname - skipped.`);
      continue;
    }

    await db.insert(teamMembers).values({
      name: nameClean,
      surname: surnameClean,
      team: cleanText(row[3]),
      role: cleanText(row[4]),
      employmentStatus: cleanText(row[5]),
      gender: cleanText(row[6]),
      dateOfBirth: cleanDateLike(row[7]),
      identityNumber: cleanNumericOrText(row[8]),
      passportNationality: cleanText(row[9]),
      passportNumber: cleanNumericOrText(row[10]),
      passportDateOfIssue: cleanDateLike(row[11]),
      passportExpiry: cleanDateLike(row[12]),
      phoneNumber: cleanText(row[13]),
      email: cleanText(row[14]),
      marriage: cleanText(row[15]),
      address: cleanText(row[16]),
      contract: cleanText(row[17]),
      nextOfKin: cleanText(row[18]),
      contactKin: cleanNumericOrText(row[19]),
    });
    imported++;
  }

  console.log(`Imported ${imported} team members (skipped ${skippedRemoved} under "Removed").`);
  process.exit(0);
}

importTeam().catch((err) => {
  console.error(err);
  process.exit(1);
});
