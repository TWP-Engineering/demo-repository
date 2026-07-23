import "server-only";

import type {
  CreateEmailOptions,
  CreateEmailRequestOptions,
  CreateEmailResponse,
} from "resend";
import { Resend } from "resend";
import { serverEnv } from "@/env/server";

const resend = new Resend(serverEnv.RESEND_API_KEY);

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
  const result = await resend.emails.send(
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
