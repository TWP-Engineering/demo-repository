import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { reviews, developmentPlans } from "@/db/reviews-schema";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDisplayDate } from "@/lib/utils";
import { nextReviewDue, reviewStatus, reviewStatusBadgeClassName } from "@/lib/review-status";
import { AddReviewForm, AddDevelopmentPlanForm } from "@/components/review-forms";

export default async function TeamMemberProfilePage({ params }: { params: Promise<{ memberId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    redirect("/dashboard");
  }

  const memberId = Number((await params).memberId);
  if (!Number.isInteger(memberId)) notFound();

  const [member] = await db.select().from(teamMembers).where(eq(teamMembers.id, memberId));
  if (!member) notFound();

  const [memberReviews, memberPlans] = await Promise.all([
    db.select().from(reviews).where(eq(reviews.teamMemberId, memberId)).orderBy(desc(reviews.reviewDate)),
    db
      .select()
      .from(developmentPlans)
      .where(eq(developmentPlans.teamMemberId, memberId))
      .orderBy(desc(developmentPlans.createdAt)),
  ]);

  const lastReview = memberReviews[0]?.reviewDate ?? null;
  const due = nextReviewDue(lastReview, member.reviewCadenceMonths);
  const status = reviewStatus(lastReview, member.reviewCadenceMonths);

  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {member.name} {member.surname}
        </h1>
        <p className="text-muted-foreground text-sm">{member.role ?? "No role on record"}</p>
      </div>

      <Card className="flex flex-wrap items-center gap-6 p-4">
        <div>
          <div className="text-muted-foreground text-xs">Last Review</div>
          <div className="text-sm font-medium">{lastReview ? formatDisplayDate(lastReview) : "—"}</div>
        </div>
        <div>
          <div className="text-muted-foreground text-xs">Next Due</div>
          <div className="text-sm font-medium">{due ? formatDisplayDate(due) : "—"}</div>
        </div>
        <div>
          <div className="text-muted-foreground text-xs">Status</div>
          <Badge className={reviewStatusBadgeClassName(status)}>{status}</Badge>
        </div>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="font-medium">Performance Reviews</h2>
        {memberReviews.length === 0 ? (
          <p className="text-muted-foreground text-sm">No reviews on record.</p>
        ) : (
          <ul className="space-y-2">
            {memberReviews.map((r) => (
              <li key={r.id} className="rounded-md border p-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{formatDisplayDate(r.reviewDate)}</span>
                  <span className="text-muted-foreground text-xs">{r.reviewerName}</span>
                </div>
                {r.notes && <p className="text-muted-foreground mt-1 text-xs">{r.notes}</p>}
              </li>
            ))}
          </ul>
        )}
        <AddReviewForm teamMemberId={member.id} />
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="font-medium">Development Plan</h2>
        {memberPlans.length === 0 ? (
          <p className="text-muted-foreground text-sm">No development plan entries yet.</p>
        ) : (
          <ul className="space-y-2">
            {memberPlans.map((p) => (
              <li key={p.id} className="rounded-md border p-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span>{p.description}</span>
                  <Badge variant={p.status === "Complete" ? "secondary" : "outline"}>{p.status}</Badge>
                </div>
                {p.targetDate && <p className="text-muted-foreground mt-1 text-xs">Target: {formatDisplayDate(p.targetDate)}</p>}
              </li>
            ))}
          </ul>
        )}
        <AddDevelopmentPlanForm teamMemberId={member.id} />
      </Card>

      <Card className="space-y-2 p-4">
        <h2 className="font-medium">Expedition Feedback</h2>
        <p className="text-muted-foreground text-sm">
          Not connected yet - this will show peer/expedition feedback once the source sheet is wired up.
        </p>
      </Card>

      <Card className="space-y-2 p-4">
        <h2 className="font-medium">AI Summary</h2>
        <p className="text-muted-foreground text-sm">Not available yet - needs an AI provider configured.</p>
      </Card>
    </div>
  );
}
