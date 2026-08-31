"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { serverEnv } from "@/env/server";

const TEMP_PASSWORD_ALPHABET =
  "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

function generateTemporaryPassword(): string {
  let result = "";
  for (let i = 0; i < 12; i++) {
    result += TEMP_PASSWORD_ALPHABET[Math.floor(Math.random() * TEMP_PASSWORD_ALPHABET.length)];
  }
  return result;
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (session.user.role !== "admin") {
    throw new Error("Only admins can manage team members.");
  }
  return session;
}

export async function addTeamMember(formData: FormData) {
  await requireAdmin();

  const name = formData.get("name");
  const email = formData.get("email");

  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Enter the colleague's name.");
  }
  if (typeof email !== "string" || !email.trim()) {
    throw new Error("Enter the colleague's email.");
  }

  const temporaryPassword = generateTemporaryPassword();

  await auth.api.createUser({
    body: {
      name: name.trim(),
      email: email.trim(),
      password: temporaryPassword,
      role: "user",
    },
    headers: await headers(),
  });

  revalidatePath("/dashboard");
  return { email: email.trim(), temporaryPassword };
}

export async function deactivateTeamMember(userId: string) {
  const session = await requireAdmin();
  if (userId === session.user.id) {
    throw new Error("You can't deactivate your own account.");
  }

  await auth.api.banUser({
    body: { userId, banReason: "Deactivated by admin" },
    headers: await headers(),
  });

  revalidatePath("/dashboard");
}

export async function reactivateTeamMember(userId: string) {
  await requireAdmin();

  await auth.api.unbanUser({
    body: { userId },
    headers: await headers(),
  });

  revalidatePath("/dashboard");
}

export async function sendPasswordResetLink(email: string) {
  await requireAdmin();

  await auth.api.requestPasswordReset({
    body: {
      email,
      redirectTo: `${serverEnv.NEXT_PUBLIC_APP_URL}/reset-password`,
    },
  });
}
