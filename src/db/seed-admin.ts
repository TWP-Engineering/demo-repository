import { serverEnv } from "@/env/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user } from "@/db/auth-schema";
import { eq } from "drizzle-orm";

async function main() {
  const email = serverEnv.ADMIN_EMAIL;
  const password = serverEnv.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set (in .env for dev) to seed the admin user."
    );
  }

  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email.toLowerCase()));

  if (existing) {
    console.log(`Admin user ${email} already exists, skipping.`);
    return;
  }

  await auth.api.createUser({
    body: {
      email,
      password,
      name: "Admin",
      role: "admin",
    },
  });

  console.log(`Admin user ${email} created.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
