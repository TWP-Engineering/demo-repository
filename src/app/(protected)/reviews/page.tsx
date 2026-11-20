import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asc, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { reviews } from "@/db/reviews-schema";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { formatDisplayDate } from "@/lib/utils";
import { nextReviewDue, reviewStatus, reviewStatusBadgeClassName } from "@/lib/review-status";

export default async function ReviewsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    redirect("/dashboard");
  }

  const [members, allReviews] = await Promise.all([
    db.select().from(teamMembers).orderBy(asc(teamMembers.surname), asc(teamMembers.name)),
    db.select().from(reviews).orderBy(desc(reviews.reviewDate)),
  ]);

  const reviewsByMember = new Map<number, typeof allReviews>();
  for (const r of allReviews) {
    const list = reviewsByMember.get(r.teamMemberId) ?? [];
    list.push(r);
    reviewsByMember.set(r.teamMemberId, list);
  }

  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Performance Reviews</h1>
        <p className="text-muted-foreground text-sm">Review cadence, history, and development plans</p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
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
