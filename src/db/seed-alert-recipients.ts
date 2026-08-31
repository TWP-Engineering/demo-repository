import { serverEnv } from "@/env/server";
import { db } from "@/db";
import { alertRecipients, alertTriggerEnum } from "@/db/schema";

async function main() {
  const emails = (serverEnv.FLEET_ALERT_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (emails.length === 0) {
    console.log("FLEET_ALERT_EMAILS is not set, nothing to seed.");
    return;
  }

  for (const triggerType of alertTriggerEnum.enumValues) {
    for (const email of emails) {
      await db
        .insert(alertRecipients)
        .values({ triggerType, email })
        .onConflictDoNothing({
          target: [alertRecipients.triggerType, alertRecipients.email],
        });
    }
  }

  console.log(
    `Seeded ${emails.length} email(s) across ${alertTriggerEnum.enumValues.length} trigger types.`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
