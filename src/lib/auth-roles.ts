import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

// "dev" sits alongside "admin" for app maintainers who need admin-level
// access to specific org-structure actions without being a full admin.
const PRIVILEGED_ROLES = new Set(["admin", "dev"]);

export async function requireAdminOrDev() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !PRIVILEGED_ROLES.has(session.user.role ?? "")) {
    throw new Error("Not authorized.");
  }
}
