import "server-only";

import type {
  CreateEmailOptions,
  CreateEmailRequestOptions,
  CreateEmailResponse,
} from "resend";
import { Resend } from "resend";
import { serverEnv } from "@/env/server";

// Constructed lazily, not at module scope - Resend's constructor validates
// the API key immediately and throws if it's missing, and Next.js imports
// every route module (including this one, via /api/cron/fleet-alerts) to
// statically analyze it during the build, before real secrets are injected.
let resend: Resend | null = null;

function getResendClient(): Resend {
  if (!resend) {
    resend = new Resend(serverEnv.RESEND_API_KEY);
  }
  return resend;
}

export type SendEmailOptions = Omit<CreateEmailOptions, "from" | "replyTo"> & {
  from?: string;
  replyTo?: string | string[];
};

export async function sendEmail(
  options: SendEmailOptions,
  requestOptions?: CreateEmailRequestOptions
): Promise<CreateEmailResponse> {
  // Cast is safe: `from`/`replyTo` exist on every branch of the underlying
  // discriminated union - only `react`/`html`/`text` vs `template` are
  // mutually exclusive, and those are passed through untouched from `options`.
  const result = await getResendClient().emails.send(
    {
      ...options,
      from: options.from ?? serverEnv.EMAIL_FROM,
      replyTo: options.replyTo ?? serverEnv.EMAIL_REPLY_TO,
    } as CreateEmailOptions,
    requestOptions
  );

  if (result.error) {
    throw new Error(`Email delivery failed: ${result.error.message}`);
  }

  return result;
}
