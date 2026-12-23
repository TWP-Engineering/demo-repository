import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { eq, and, desc, asc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { events, eventPersonnel } from "@/db/expeditions-schema";
import { reviews, developmentPlans, teamMemberDocuments, expeditionFeedback } from "@/db/reviews-schema";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDisplayDate } from "@/lib/utils";
import { nextReviewDue, reviewStatus, reviewStatusBadgeClassName } from "@/lib/review-status";
import { getReviewerScope, canAccessTeamMember } from "@/lib/reviewer-scope";
import { AddReviewForm, AddDevelopmentPlanForm } from "@/components/review-forms";
import { TeamDocumentsCard } from "@/components/team-documents-card";
import { ExpeditionFeedbackCard } from "@/components/expedition-feedback-card";
import { ExpeditionHistoryCard } from "@/components/expedition-history-card";
import { AiSummaryCard } from "@/components/ai-summary-card";
import { ManagerAssignment } from "@/components/manager-assignment";

export default async function TeamMemberProfilePage({ params }: { params: Promise<{ memberId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const scope = await getReviewerScope(session);
  const canUseAiSummary = scope.kind === "admin" || session?.user.role === "dev";

  const memberId = Number((await params).memberId);
  if (!Number.isInteger(memberId)) notFound();
  if (!canAccessTeamMember(scope, memberId)) {
    redirect("/dashboard");
  }

  const [member] = await db.select().from(teamMembers).where(eq(teamMembers.id, memberId));
  if (!member) notFound();

  const [memberReviews, memberPlans, memberDocuments, memberFeedback, memberExpeditions, manager, allMembers] = await Promise.all([
    db.query.reviews.findMany({
      where: eq(reviews.teamMemberId, memberId),
      orderBy: desc(reviews.reviewDate),
      with: { lineItems: true },
    }),
    db
      .select()
      .from(developmentPlans)
      .where(eq(developmentPlans.teamMemberId, memberId))
      .orderBy(asc(developmentPlans.targetDate)), // nulls last by default in Postgres
    db
      .select()
      .from(teamMemberDocuments)
      .where(eq(teamMemberDocuments.teamMemberId, memberId))
      .orderBy(desc(teamMemberDocuments.uploadedAt)),
    db
      .select()
      .from(expeditionFeedback)
      .where(eq(expeditionFeedback.teamMemberId, memberId))
      .orderBy(desc(expeditionFeedback.submittedAt)),
    db
      .select({
        id: events.id,
        title: events.title,
        code: events.code,
        river: events.river,
        basin: events.basin,
        startDate: events.startDate,
        endDate: events.endDate,
        role: eventPersonnel.role,
      })
      .from(eventPersonnel)
      .innerJoin(events, eq(eventPersonnel.eventId, events.id))
      .where(and(eq(eventPersonnel.teamMemberId, memberId), eq(events.type, "Expedition")))
      .orderBy(desc(events.startDate)),
    member.managerId
      ? db.select().from(teamMembers).where(eq(teamMembers.id, member.managerId)).then((rows) => rows[0] ?? null)
      : Promise.resolve(null),
    scope.kind === "admin"
      ? db.select({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname }).from(teamMembers).orderBy(asc(teamMembers.surname))
      : Promise.resolve([]),
  ]);

  const lastReview = memberReviews[0]?.reviewDate ?? null;
  const due = nextReviewDue(lastReview, member.reviewCadenceMonths);
  const status = reviewStatus(lastReview, member.reviewCadenceMonths);
  const todayDateString = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/reviews">
            <ArrowLeft className="size-3.5" /> Back to Reviews
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">
          {member.name} {member.surname}
        </h1>
        <p className="text-muted-foreground text-sm">{member.role ?? "No role on record"}</p>
      </div>

      {canUseAiSummary && <AiSummaryCard teamMemberId={member.id} />}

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
        <div>
          <div className="text-muted-foreground text-xs">Performance Manager</div>
          <div className="text-sm font-medium">{manager ? `${manager.name} ${manager.surname}` : "—"}</div>
        </div>
      </Card>

      {scope.kind === "admin" && (
        <Card className="p-4">
          <ManagerAssignment teamMemberId={member.id} managerId={member.managerId} options={allMembers} />
        </Card>
      )}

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
                {r.lineItems.length > 0 && <ReviewLineItemsView lineItems={r.lineItems} />}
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
            {memberPlans.map((p) => {
              const overdue = p.status !== "Complete" && p.targetDate !== null && p.targetDate < todayDateString;
              return (
                <li key={p.id} className={`rounded-md border p-2 text-sm ${overdue ? "border-destructive/60" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span>{p.description}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {overdue && <Badge className="bg-destructive text-white">Overdue</Badge>}
                      <Badge variant={p.status === "Complete" ? "secondary" : "outline"}>{p.status}</Badge>
                    </div>
                  </div>
                  {p.targetDate && <p className="text-muted-foreground mt-1 text-xs">Target: {formatDisplayDate(p.targetDate)}</p>}
                </li>
              );
            })}
          </ul>
        )}
        <AddDevelopmentPlanForm teamMemberId={member.id} />
      </Card>

      <TeamDocumentsCard
        teamMemberId={member.id}
        documents={memberDocuments.map((d) => ({
          id: d.id,
          documentType: d.documentType,
          fileName: d.fileName,
          uploadedAt: d.uploadedAt.toISOString().slice(0, 10),
        }))}
        workContractSignedDate={member.workContractSignedDate}
        rescueCoExpiryDate={member.rescueCoExpiryDate}
        passportNumber={member.passportNumber}
        passportExpiry={member.passportExpiry}
      />

      <ExpeditionFeedbackCard
        entries={memberFeedback.map((f) => ({
          id: f.id,
          ratedRole: f.ratedRole,
          expeditionName: f.expeditionName,
          rating: f.rating,
          positiveComments: f.positiveComments,
          improvementComments: f.improvementComments,
          submittedAt: f.submittedAt.toISOString().slice(0, 10),
        }))}
      />

      <ExpeditionHistoryCard entries={memberExpeditions} />
    </div>
  );
}

const RATING_BADGE_CLASS: Record<string, string> = {
  Excellent: "bg-emerald-600 text-white",
  "Very Good": "bg-emerald-600/70 text-white",
  Good: "bg-emerald-600/50 text-white",
  Mixed: "bg-orange-500 text-black",
  "Significant Issues": "bg-destructive text-white",
};

function ReviewLineItemsView({
  lineItems,
}: {
  lineItems: Array<{ id: number; category: string; competency: string; rating: string | null; comments: string | null; sortOrder: number }>;
}) {
  const byCategory = new Map<string, typeof lineItems>();
  for (const item of [...lineItems].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const list = byCategory.get(item.category) ?? [];
    list.push(item);
    byCategory.set(item.category, list);
  }

  return (
    <details className="group mt-2">
      <summary className="text-muted-foreground cursor-pointer text-xs font-medium">
        {lineItems.length} categor{lineItems.length === 1 ? "y" : "ies"} rated
      </summary>
      <div className="mt-2 space-y-3">
        {Array.from(byCategory.entries()).map(([category, items]) => (
          <div key={category}>
            <div className="text-xs font-semibold">{category}</div>
            <ul className="mt-1 space-y-1">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <span className="font-medium">{item.competency}</span>
                    {item.comments && <span className="text-muted-foreground"> — {item.comments}</span>}
                  </div>
                  {item.rating && (
                    <Badge className={`${RATING_BADGE_CLASS[item.rating] ?? ""} shrink-0`}>{item.rating}</Badge>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
