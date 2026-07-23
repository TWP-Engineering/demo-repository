import { z } from "zod";

const appEnvSchema = z.enum(["dev", "test", "main"]);

const devDefaults = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
} as const;

const clientEnvSchema = z
  .object({
    NEXT_PUBLIC_APP_ENV: appEnvSchema.default("dev"),
    NEXT_PUBLIC_APP_URL: z.url(),
  })
  .superRefine((env, ctx) => {
    if (env.NEXT_PUBLIC_APP_ENV === "dev") {
      return;
    }

    if (env.NEXT_PUBLIC_APP_URL === devDefaults.NEXT_PUBLIC_APP_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_APP_URL"],
        message: `NEXT_PUBLIC_APP_URL is using its development default while NEXT_PUBLIC_APP_ENV is ${env.NEXT_PUBLIC_APP_ENV}`,
      });
    }
  });

export type ClientEnv = z.infer<typeof clientEnvSchema>;

// Next.js inlines only direct `process.env.NEXT_PUBLIC_*` references into the
// browser bundle - it cannot inline dynamic access like `process.env[key]` or
// `{ ...process.env }`. This object must be built with literal references.
const publicEnvironment = {
  NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
};

export const clientEnv =
  process.env.SKIP_ENV_VALIDATION === "1"
    ? (publicEnvironment as ClientEnv)
    : clientEnvSchema.parse(publicEnvironment);
