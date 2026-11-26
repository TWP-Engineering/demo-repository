import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { eventPersonnel } from "@/db/expeditions-schema";
import { expeditionFeedback } from "@/db/reviews-schema";
import { sql } from "drizzle-orm";

// Local dev-only convenience: the real team roster import (db:seed:team)
// needs a spreadsheet that isn't checked into the repo. This instead derives
// a minimal team_members table from the names already present in imported
// expedition/feedback data, purely so the Reviews and Expeditions pages have
// something to display locally. Not meant for test/production, which get
// the real roster via db:seed:team instead.
function splitName(rawName: string): { name: string; surname: string } {
  const normalized = rawName.replace(/\s+/g, " ").trim();
  const parts = normalized.split(" ");
  if (parts.length === 1) return { name: parts[0], surname: "" };
  return { name: parts.slice(0, -1).join(" "), surname: parts[parts.length - 1] };
}

async function main() {
  const existing = await db.select({ id: teamMembers.id }).from(teamMembers);
  if (existing.length > 0) {
    console.log(`team_members already has ${existing.length} rows - not touching it.`);
    return;
  }

  const [personnelNames, feedbackNames] = await Promise.all([
    db.selectDistinct({ rawName: eventPersonnel.rawName }).from(eventPersonnel),
    db.selectDistinct({ rawName: expeditionFeedback.rawName }).from(expeditionFeedback),
  ]);

  const uniqueNames = [...new Set([...personnelNames, ...feedbackNames].map((r) => r.rawName.replace(/\s+/g, " ").trim()))].filter(
    Boolean
  );

  if (uniqueNames.length === 0) {
    console.log("No personnel names found in event_personnel or expedition_feedback - nothing to seed.");
    return;
  }

  await db.insert(teamMembers).values(uniqueNames.map((rawName) => splitName(rawName)));
  console.log(`Inserted ${uniqueNames.length} team members from imported data.`);

  const [personnelBackfill, feedbackBackfill] = await Promise.all([
    db.execute(sql`
      update event_personnel ep
      set team_member_id = tm.id
      from team_members tm
      where ep.team_member_id is null
        and lower(regexp_replace(ep.raw_name, '\\s+', ' ', 'g')) = lower(trim(tm.name || ' ' || tm.surname))
    `),
    db.execute(sql`
      update expedition_feedback ef
      set team_member_id = tm.id
      from team_members tm
      where ef.team_member_id is null
        and lower(regexp_replace(ef.raw_name, '\\s+', ' ', 'g')) = lower(trim(tm.name || ' ' || tm.surname))
    `),
  ]);

  console.log(`Backfilled team_member_id on ${personnelBackfill.rowCount} event_personnel rows.`);
  console.log(`Backfilled team_member_id on ${feedbackBackfill.rowCount} expedition_feedback rows.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => process.exit(0));
