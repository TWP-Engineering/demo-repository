import { readFileSync } from "node:fs";
import { db } from "@/db";
import { expeditionFeedback } from "@/db/reviews-schema";
import { teamMembers } from "@/db/schema";
import { parseCSV, cell } from "./lib/csv";

// One-off import of the "Post Expedition Review" Google Form responses
// (exported as CSV). Only the two roles with a reliable name field in the
// form - Expedition Lead and Research Lead - are extracted as per-person
// ratings; everything else in the form (land support, boat captains,
// logistics/safety/storytelling feedback) is team-level or too unstructured
// to attribute to one person, so it's intentionally left out. Re-running
// this against a fresher export re-imports everything from scratch (there's
// no stable row key to upsert against, unlike the expedition sheet import).
const COLUMNS = {
  TIMESTAMP: 1,
  EMAIL: 2,
  EXPEDITION_NAME: 3,
  RESPONDENT_ROLE: 4,
  EXPEDITION_LEADER: 17,
  EXPEDITION_LEADER_OTHER: 18,
  EXPEDITION_LEADER_RATING: 19,
  EXPEDITION_LEADER_POSITIVE: 20,
  EXPEDITION_LEADER_IMPROVE: 21,
  RESEARCH_LEADER: 22,
  RESEARCH_LEADER_OTHER: 23,
  RESEARCH_LEADER_RATING: 24,
  RESEARCH_LEADER_POSITIVE: 25,
  RESEARCH_LEADER_IMPROVE: 26,
} as const;

const SHEETS_EPOCH_UTC_MS = Date.UTC(1899, 11, 30);

// Google Forms' CSV export normally renders the Timestamp column as
// "M/D/YYYY H:MM:SS" (US format, regardless of spreadsheet locale), but a
// handful of rows come through as a raw Sheets date serial instead (an
// underlying cell-format quirk, not a different form submission format).
function parseTimestamp(raw: string): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const serial = Number(trimmed);
    return new Date(SHEETS_EPOCH_UTC_MS + serial * 86_400_000);
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function resolveName(dropdownValue: string, otherValue: string): string | null {
  const name = dropdownValue === "Other" ? otherValue : dropdownValue;
  return name.trim() || null;
}

function parseRating(raw: string): number | null {
  if (!raw.trim()) return null;
  const n = Number(raw.trim());
  return Number.isFinite(n) ? n : null;
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: tsx scripts/import-expedition-feedback-csv.ts <path-to-csv>");
    process.exit(1);
  }

  const members = await db.select({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname }).from(teamMembers);
  const memberIdByFullName = new Map(members.map((m) => [`${m.name} ${m.surname}`.toLowerCase().trim(), m.id]));

  const rows = parseCSV(readFileSync(filePath, "utf-8")).filter((r) => r.length > 1 || r[0] !== "");
  const dataRows = rows.slice(1);

  const toInsert: (typeof expeditionFeedback.$inferInsert)[] = [];
  let skippedBadTimestamp = 0;

  for (const row of dataRows) {
    const submittedAt = parseTimestamp(cell(row, COLUMNS.TIMESTAMP));
    if (!submittedAt) {
      skippedBadTimestamp++;
      continue;
    }

    const expeditionName = cell(row, COLUMNS.EXPEDITION_NAME) || "Unnamed expedition";
    const respondentEmail = cell(row, COLUMNS.EMAIL) || null;
    const respondentRole = cell(row, COLUMNS.RESPONDENT_ROLE) || null;

    const expeditionLeaderName = resolveName(cell(row, COLUMNS.EXPEDITION_LEADER), cell(row, COLUMNS.EXPEDITION_LEADER_OTHER));
    if (expeditionLeaderName) {
      toInsert.push({
        teamMemberId: memberIdByFullName.get(expeditionLeaderName.toLowerCase().trim()) ?? null,
        rawName: expeditionLeaderName,
        ratedRole: "Expedition Lead",
        expeditionName,
        rating: parseRating(cell(row, COLUMNS.EXPEDITION_LEADER_RATING)),
        positiveComments: cell(row, COLUMNS.EXPEDITION_LEADER_POSITIVE) || null,
        improvementComments: cell(row, COLUMNS.EXPEDITION_LEADER_IMPROVE) || null,
        respondentEmail,
        respondentRole,
        submittedAt,
      });
    }

    const researchLeaderName = resolveName(cell(row, COLUMNS.RESEARCH_LEADER), cell(row, COLUMNS.RESEARCH_LEADER_OTHER));
    if (researchLeaderName) {
      toInsert.push({
        teamMemberId: memberIdByFullName.get(researchLeaderName.toLowerCase().trim()) ?? null,
        rawName: researchLeaderName,
        ratedRole: "Research Lead",
        expeditionName,
        rating: parseRating(cell(row, COLUMNS.RESEARCH_LEADER_RATING)),
        positiveComments: cell(row, COLUMNS.RESEARCH_LEADER_POSITIVE) || null,
        improvementComments: cell(row, COLUMNS.RESEARCH_LEADER_IMPROVE) || null,
        respondentEmail,
        respondentRole,
        submittedAt,
      });
    }
  }

  if (toInsert.length > 0) {
    await db.insert(expeditionFeedback).values(toInsert);
  }

  const matched = toInsert.filter((r) => r.teamMemberId !== null).length;
  console.log(
    `Imported ${toInsert.length} feedback ratings from ${dataRows.length} submissions (skipped ${skippedBadTimestamp} with an unparseable timestamp).`
  );
  console.log(`Matched to an existing team member: ${matched}/${toInsert.length}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => process.exit(0));
