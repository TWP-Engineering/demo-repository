import { loadEnvConfig } from "@next/env";
import { z } from "zod";

// Next.js loads .env* automatically for `next dev`/`next build`, but not for
// standalone scripts (seed, migrations). Loading it here means anything that
// imports serverEnv - app code or a plain `tsx` script - sees the same values.
loadEnvConfig(process.cwd());

const appEnvSchema = z.enum(["dev", "test", "main"]);

const devDefaults = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgres://postgres:postgres@localhost:5432/twp",
  BETTER_AUTH_SECRET: "dev-better-auth-secret-please-replace-me-32chars",
  RESEND_API_KEY: "dev-resend-api-key",
  EMAIL_FROM: "TWP Operations <dev@thewildernessprojectoperations.local>",
} as const;

const serverEnvSchema = z
  .object({
    NEXT_PUBLIC_APP_ENV: appEnvSchema.default("dev"),
    NEXT_PUBLIC_APP_URL: z.url(),

    DATABASE_URL: z.string().min(1),

    BETTER_AUTH_SECRET: z.string().min(32),

    // Only required to run `npm run db:seed:admin`, not the app itself.
    ADMIN_EMAIL: z.email().optional(),
    ADMIN_PASSWORD: z.string().min(1).optional(),

    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
    S3_ENDPOINT_URL_S3: z.url(),
    S3_REGION: z.string().min(1),
    S3_BUCKET: z.string().min(1),

    RESEND_API_KEY: z.string().min(1),
    EMAIL_FROM: z.string().min(1),
    EMAIL_REPLY_TO: z.email(),

    // Only required to run `npm run db:seed:alert-recipients` (a one-time
    // migration into the DB-backed mailing list managed from the dashboard),
    // not the app itself - alert emails now read recipients from the
    // alert_recipients table via getAlertRecipients().
    FLEET_ALERT_EMAILS: z.string().optional(),

    // Optional: enables the checklist's nearest-town lookup via GeoNames. When
    // unset (or the lookup fails) it falls back to OpenStreetMap's area lookup.
    GEONAMES_USERNAME: z.string().min(1).optional(),

    // Shared secret required to call /api/cron/fleet-alerts. Optional, but
    // when unset that route always rejects rather than running unauthenticated.
    CRON_SECRET: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NEXT_PUBLIC_APP_ENV === "dev") {
      return;
    }

    for (const [key, developmentValue] of Object.entries(devDefaults)) {
      const environmentKey = key as keyof typeof devDefaults;

      if (env[environmentKey] === developmentValue) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: `${key} is using its development default while NEXT_PUBLIC_APP_ENV is ${env.NEXT_PUBLIC_APP_ENV}`,
        });
      }
    }

    if (env.EMAIL_FROM.includes(".local")) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_FROM"],
        message: `EMAIL_FROM looks like a local development sender address while NEXT_PUBLIC_APP_ENV is ${env.NEXT_PUBLIC_APP_ENV}`,
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const serverEnv =
  process.env.SKIP_ENV_VALIDATION === "1"
    ? (process.env as unknown as ServerEnv)
    : serverEnvSchema.parse(process.env);
