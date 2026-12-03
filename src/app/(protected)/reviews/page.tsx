import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asc, desc, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { reviews } from "@/db/reviews-schema";
import { formatDisplayDate } from "@/lib/utils";
import { nextReviewDue, reviewStatus } from "@/lib/review-status";
import { getReviewerScope } from "@/lib/reviewer-scope";
import { ReviewsTable, type ReviewsTableRow } from "@/components/reviews-table";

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

  const rows: ReviewsTableRow[] = members.map((member) => {
    const memberReviews = reviewsByMember.get(member.id) ?? [];
    const lastReview = memberReviews[0]?.reviewDate ?? null;
    const due = nextReviewDue(lastReview, member.reviewCadenceMonths);
    const status = reviewStatus(lastReview, member.reviewCadenceMonths);

    return {
      id: member.id,
      fullName: `${member.name} ${member.surname}`,
      team: member.team ?? "",
      managerName: member.managerId ? (nameById.get(member.managerId) ?? "—") : "—",
      lastReviewDisplay: lastReview ? formatDisplayDate(lastReview) : "—",
      nextDueDisplay: due ? formatDisplayDate(due) : "—",
      status,
    };
  });

  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Performance Reviews</h1>
        <p className="text-muted-foreground text-sm">
          {scope.kind === "admin" ? "Review cadence, history, and development plans" : "Your direct reports"}
        </p>
      </div>

      <ReviewsTable rows={rows} />
    </div>
  );
}
