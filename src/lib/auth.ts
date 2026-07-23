import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { admin } from "better-auth/plugins";
import { serverEnv } from "@/env/server";
import { db } from "@/db";
import * as schema from "@/db/full-schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  plugins: [admin()],
  secret: serverEnv.BETTER_AUTH_SECRET,
  baseURL: serverEnv.NEXT_PUBLIC_APP_URL,
});
