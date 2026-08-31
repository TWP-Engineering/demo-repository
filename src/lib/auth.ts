import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { admin } from "better-auth/plugins";
import { serverEnv } from "@/env/server";
import { db } from "@/db";
import * as schema from "@/db/full-schema";
import { sendEmail } from "@/emails/server";
import { PasswordResetEmail } from "@/emails/templates/password-reset-email";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your TWP Dashboard password",
        react: PasswordResetEmail({ name: user.name, url }),
      });
    },
  },
  plugins: [admin()],
  secret: serverEnv.BETTER_AUTH_SECRET,
  baseURL: serverEnv.NEXT_PUBLIC_APP_URL,
});
