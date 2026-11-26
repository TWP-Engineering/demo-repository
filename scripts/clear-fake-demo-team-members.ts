import { db } from "@/db";
import { teamMembers } from "@/db/schema";

// One-off: removes the demo site's 5 fictional team members (Alex Carter,
// Priya Shah, Jordan Lee, Maria Santos, Ben Okafor) and everything that
// cascades from them (their reviews, development plans, expedition
// feedback, and documents), ahead of populating the demo DB with the real
// 2027 expedition plan's personnel. Safe to run only against the demo
// database - never the real team roster.
async function main() {
  const deleted = await db.delete(teamMembers).returning({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname });
  console.log(`Deleted ${deleted.length} team member(s):`, deleted.map((d) => `${d.name} ${d.surname}`).join(", "));
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
