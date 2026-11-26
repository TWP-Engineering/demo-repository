import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";

// Scoped access to Reviews data: admins see everyone. Anyone else sees only
// the people whose team_members.manager_id points at the team_members row
// matching their own login email - no separate "manager" role is needed,
// since who manages whom is already data (teamMembers.managerId), not an
// account permission.
export type ReviewerScope =
  | { kind: "admin" }
  | { kind: "manager"; managedTeamMemberIds: number[] }
  | { kind: "none" };

export async function getReviewerScope(session: { user: { email: string; role?: string | null } } | null): Promise<ReviewerScope> {
  if (!session) return { kind: "none" };
  if (session.user.role === "admin") return { kind: "admin" };

  const [selfMember] = await db.select({ id: teamMembers.id }).from(teamMembers).where(eq(teamMembers.email, session.user.email));
  if (!selfMember) return { kind: "none" };

  const reports = await db.select({ id: teamMembers.id }).from(teamMembers).where(eq(teamMembers.managerId, selfMember.id));
  if (reports.length === 0) return { kind: "none" };

  return { kind: "manager", managedTeamMemberIds: reports.map((r) => r.id) };
}

export function canAccessTeamMember(scope: ReviewerScope, teamMemberId: number): boolean {
  if (scope.kind === "admin") return true;
  if (scope.kind === "manager") return scope.managedTeamMemberIds.includes(teamMemberId);
  return false;
}
