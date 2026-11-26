import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asc, desc, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { reviews } from "@/db/reviews-schema";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { formatDisplayDate } from "@/lib/utils";
import { nextReviewDue, reviewStatus, reviewStatusBadgeClassName } from "@/lib/review-status";
import { getReviewerScope } from "@/lib/reviewer-scope";

export default async function ReviewsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const scope = await getReviewerScope(session);
  if (scope.kind === "none") {
    redirect("/dashboard");
  }

  const [members, allReviews, allMembers] = await Promise.all([
    scope.kind === "admin"
      ? db.select().from(teamMembers).orderBy(asc(teamMembers.surname), asc(teamMembers.name))
      : db
          .select()
          .from(teamMembers)
          .where(inArray(teamMembers.id, scope.managedTeamMemberIds))
          .orderBy(asc(teamMembers.surname), asc(teamMembers.name)),
    db.select().from(reviews).orderBy(desc(reviews.reviewDate)),
    db.select({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname }).from(teamMembers),
  ]);

  const reviewsByMember = new Map<number, typeof allReviews>();
  for (const r of allReviews) {
    const list = reviewsByMember.get(r.teamMemberId) ?? [];
    list.push(r);
    reviewsByMember.set(r.teamMemberId, list);
  }

  const nameById = new Map(allMembers.map((m) => [m.id, `${m.name} ${m.surname}`]));

  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Performance Reviews</h1>
        <p className="text-muted-foreground text-sm">
          {scope.kind === "admin" ? "Review cadence, history, and development plans" : "Your direct reports"}
        </p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Manager</TableHead>
            <TableHead>Last Review</TableHead>
            <TableHead>Next Due</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const memberReviews = reviewsByMember.get(member.id) ?? [];
            const lastReview = memberReviews[0]?.reviewDate ?? null;
            const due = nextReviewDue(lastReview, member.reviewCadenceMonths);
            const status = reviewStatus(lastReview, member.reviewCadenceMonths);

            return (
              <TableRow key={member.id}>
                <TableCell className="font-medium">
                  {member.name} {member.surname}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {member.managerId ? (nameById.get(member.managerId) ?? "—") : "—"}
                </TableCell>
                <TableCell>{lastReview ? formatDisplayDate(lastReview) : "—"}</TableCell>
                <TableCell>{due ? formatDisplayDate(due) : "—"}</TableCell>
                <TableCell>
                  <Badge className={reviewStatusBadgeClassName(status)}>{status}</Badge>
                </TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/reviews/${member.id}`}>View Profile</Link>
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
