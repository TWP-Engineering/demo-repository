import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import * as xlsx from "xlsx";
import * as path from "path";

const SPREADSHEET_PATH = path.join(
  process.cwd(),
  "Spreadsheets",
  "Vehicle license expiry and services log (1).xlsx"
);

const VEHICLE_ROW_START = 2;
const VEHICLE_ROW_END = 13;

const TRAILER_ROW_START = 17;
const TRAILER_ROW_END = 21;

function excelSerialToISODate(serial: number): string {
  const ms = Math.round((serial - 25569) * 86400 * 1000);
  return new Date(ms).toISOString().slice(0, 10);
}

function parseFlexibleDate(raw: unknown): string | null {
  if (raw == null) return null;
  if (typeof raw === "number") return excelSerialToISODate(raw);
  const s = String(raw).trim();
  const m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/);
  if (!m) return null;
  let [, dd, mm, yyyy] = m;
  if (yyyy.length === 2) yyyy = `20${yyyy}`;
  const iso = `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  return isNaN(new Date(iso).getTime()) ? null : iso;
}

function parseMileageAndTrailingDate(raw: unknown): {
  mileage: number | null;
  asOfDate: string | null;
  raw: string | null;
} {
  if (raw == null) return { mileage: null, asOfDate: null, raw: null };
  const s = String(raw).trim();
  const unitMatch = s.match(/^(\d[\d ]*\d|\d)\s*(?:k\.?ms?|kim)/i);
  let mileage: number | null = null;
  if (unitMatch) {
    mileage = parseInt(unitMatch[1].replace(/\s/g, ""), 10);
  } else if (/^\d[\d ]*$/.test(s)) {
    mileage = parseInt(s.replace(/\s/g, ""), 10);
  }
  const dateMatch = s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  const asOfDate = dateMatch ? parseFlexibleDate(dateMatch[0]) : null;
  return { mileage, asOfDate, raw: s };
}

function normalizeReg(rawLabel: string): string | null {
  const m = rawLabel.match(/^([A-Z]{3})\s?(\d{3})\s?([A-Z]{2})/i);
  if (!m) return null;
  return `${m[1]}${m[2]}${m[3]}`.toUpperCase();
}

function extractColorAndCallsign(rawLabel: string): {
  color: string | null;
  callsign: string | null;
} {
  let rest = rawLabel.replace(/^[A-Z]{3}\s?\d{3}\s?[A-Z]{2}/i, "").trim();
  const colors = ["White", "Beige", "Grey", "Green"];
  let color: string | null = null;
  for (const c of colors) {
    const re = new RegExp(`\\(?${c}\\)?`, "i");
    if (re.test(rest)) {
      color = c;
      rest = rest.replace(re, "").trim();
      break;
    }
  }
  rest = rest.replace(/\d\.\d\s*(\(V\d+\))?/gi, "").trim();
  rest = rest.replace(/\(\s*\)/g, "").trim();
  return { color, callsign: rest.length > 0 ? rest : null };
}

function extractTrailerPurpose(rawLabel: string): string | null {
  const rest = rawLabel
    .replace(/^[A-Z]{3}\s?\d{3}\s?[A-Z]{2}/i, "")
    .replace(/^\s*-\s*/, "")
    .trim();
  return rest.length > 0 ? rest : null;
}

function toBool(raw: unknown): boolean {
  if (raw == null) return false;
  const s = String(raw).trim().toLowerCase();
  return s === "yes" || s === "1" || s === "fitted";
}

function cleanText(raw: unknown): string | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

async function importFleet() {
  const { db } = await import("./index");
  const { vehicles, mileageHistory, serviceLogs } = await import("./schema");

  const wb = xlsx.readFile(SPREADSHEET_PATH);

  const vehicleSheet = wb.Sheets["All vehicle services"];
  const vehicleRows: unknown[][] = xlsx.utils.sheet_to_json(vehicleSheet, {
    header: 1,
    defval: null,
  });

  const tipSheet = wb.Sheets["TIP IBDF"];
  const tipRows: unknown[][] = xlsx.utils.sheet_to_json(tipSheet, {
    header: 1,
    defval: null,
  });
  const tipByReg = new Map<string, unknown[]>();
  for (const row of tipRows) {
    if (typeof row[0] !== "string") continue;
    const reg = normalizeReg(row[0]);
    if (reg) tipByReg.set(reg, row);
  }

  const cleared = await db.delete(vehicles).returning({ id: vehicles.id });
  if (cleared.length > 0) {
    console.log(
      `Cleared ${cleared.length} existing vehicle row(s) (mileage_history/service_logs cascade with them).`
    );
  }

  let vehiclesImported = 0;
  let historyRowsImported = 0;

  for (let i = VEHICLE_ROW_START; i <= VEHICLE_ROW_END; i++) {
    const row = vehicleRows[i];
    if (!row || typeof row[0] !== "string") continue;
    const rawLabel = row[0];
    if (/spare original tyres/i.test(rawLabel)) continue;

    const reg = normalizeReg(rawLabel);
    if (!reg) {
      console.warn(
        `[CHECK] Could not parse a registration number from "${rawLabel}" - row skipped.`
      );
      continue;
    }
    const { color, callsign } = extractColorAndCallsign(rawLabel);

    const lastServiceMileage = parseMileageAndTrailingDate(row[12]);
    const currentMileage = parseMileageAndTrailingDate(row[13]);
    const nextServiceDue = parseMileageAndTrailingDate(row[14]);
    const aaCarnetExpiry = parseFlexibleDate(row[2]);
    const licenseDiscExpiry = parseFlexibleDate(row[10]);
    const lastServiceDate = parseFlexibleDate(row[11]);

    const tip = tipByReg.get(reg);

    const importNotes: string[] = [
      "makeModel not present in source spreadsheet - fill in manually.",
    ];
    if (row[2] != null && aaCarnetExpiry == null) {
      importNotes.push(`AA Carnet cell was not a clean date: "${row[2]}"`);
    }
    if (row[12] != null && lastServiceMileage.mileage == null) {
      importNotes.push(`Last service mileage unparsed: "${row[12]}"`);
    }
    if (row[13] != null && currentMileage.mileage == null) {
      importNotes.push(`Current mileage unparsed: "${row[13]}"`);
    }
    if (row[14] != null && nextServiceDue.mileage == null) {
      importNotes.push(`Next service due mileage unparsed: "${row[14]}"`);
    }

    const [inserted] = await db
      .insert(vehicles)
      .values({
        registrationNumber: reg,
        makeModel: "Unknown - not in source spreadsheet",
        color,
        callsign,
        currentLocation: cleanText(row[1]) ?? cleanText(row[19]),
        currentMileage: currentMileage.mileage ?? 0,
        lastServiceDate,
        lastServiceMileage: lastServiceMileage.mileage,
        nextServiceDueMileage: nextServiceDue.mileage,
        insuranceDetails: cleanText(row[3]),
        policeClearance: toBool(row[4]),
        keyManagement: null,
        masterKeyTag: cleanText(row[5]),
        spareKeys: cleanText(row[6]),
        twoWayRadio: cleanText(row[7]),
        tractionRope: toBool(row[8]),
        longRangeFuelTank: toBool(row[9]),
        licenseDiscExpiry,
        tyresReplacedNote: cleanText(row[15]),
        insuranceProvider: cleanText(row[16]),
        checklistNotes: cleanText(row[17]),
        generalNotes: cleanText(row[18]),
        aaCarnetExpiry,
        tip: tip ? cleanText(tip[2] as string) : null,
        ibdf: tip ? cleanText((tip[1] as string) ?? null) : null,
        carnet: tip ? String(tip[3] ?? "") || null : null,
        landSupportName: tip ? cleanText(tip[4] as string) : null,
        visas: tip ? cleanText(tip[5] as string) : null,
        nextDestination: tip ? cleanText(tip[7] as string) : null,
        sourceLabel: rawLabel,
        importNotes: importNotes.join(" | "),
      })
      .returning({ id: vehicles.id });

    vehiclesImported++;

    const historySheet = wb.Sheets[reg];
    if (historySheet) {
      const historyRows: unknown[][] = xlsx.utils.sheet_to_json(historySheet, {
        header: 1,
        defval: null,
      });
      for (let h = 2; h < historyRows.length; h++) {
        const hrow = historyRows[h];
        if (!hrow || hrow[0] == null) continue;
        const serviceDate = parseFlexibleDate(hrow[0]);
        if (!serviceDate) continue;
        const description = cleanText(hrow[1]);
        const mileageParsed = parseMileageAndTrailingDate(hrow[2]);
        let notes = cleanText(hrow[3]);
        if (hrow[2] != null && mileageParsed.mileage == null) {
          const raw = `unparsed mileage: "${hrow[2]}"`;
          notes = notes ? `${notes} | ${raw}` : raw;
        }

        await db.insert(serviceLogs).values({
          vehicleId: inserted.id,
          serviceDate,
          mileageAtService: mileageParsed.mileage,
          description,
          notes,
        });
        historyRowsImported++;
      }
    }

    if (currentMileage.mileage != null) {
      await db.insert(mileageHistory).values({
        vehicleId: inserted.id,
        mileageRecorded: currentMileage.mileage,
        dateRecorded: currentMileage.asOfDate
          ? new Date(currentMileage.asOfDate)
          : new Date(),
        source: "Manual Override",
      });
    }
  }

  let trailersImported = 0;

  for (let i = TRAILER_ROW_START; i <= TRAILER_ROW_END; i++) {
    const row = vehicleRows[i];
    if (!row || typeof row[0] !== "string") continue;
    const rawLabel = row[0];

    const reg = normalizeReg(rawLabel);
    if (!reg) {
      console.warn(
        `[CHECK] Could not parse a registration number from trailer row "${rawLabel}" - row skipped.`
      );
      continue;
    }
    const purpose = extractTrailerPurpose(rawLabel);
    const aaCarnetExpiry = parseFlexibleDate(row[2]);
    const licenseDiscExpiry = parseFlexibleDate(row[10]);

    const tip = tipByReg.get(reg);

    await db.insert(vehicles).values({
      assetType: "Trailer",
      registrationNumber: reg,
      makeModel: "N/A - trailer",
      currentLocation: cleanText(row[11]) ?? cleanText(row[1]),
      currentMileage: 0,
      insuranceDetails: cleanText(row[3]),
      policeClearance: toBool(row[4]),
      equipment: purpose,
      licenseDiscExpiry,
      generalNotes: cleanText(row[12]),
      aaCarnetExpiry,
      tip: tip ? cleanText(tip[2] as string) : null,
      ibdf: tip ? cleanText((tip[1] as string) ?? null) : null,
      carnet: tip ? String(tip[3] ?? "") || null : null,
      landSupportName: tip ? cleanText(tip[4] as string) : null,
      visas: tip ? cleanText(tip[5] as string) : null,
      nextDestination: tip ? cleanText(tip[7] as string) : null,
      sourceLabel: rawLabel,
      importNotes: "Trailer - service/mileage tracking not applicable.",
    });

    trailersImported++;
  }

  console.log(
    `Imported ${vehiclesImported} vehicles, ${trailersImported} trailers, and ${historyRowsImported} service log rows from the spreadsheet.`
  );
  process.exit(0);
}

importFleet().catch((err) => {
  console.error(err);
  process.exit(1);
});
