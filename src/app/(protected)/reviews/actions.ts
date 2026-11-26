"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import {
  reviews,
  reviewLineItems,
  reviewRatingEnum,
  developmentPlans,
  teamMemberDocuments,
  teamDocumentTypeEnum,
  expeditionFeedback,
} from "@/db/reviews-schema";
import { s3, S3_BUCKET } from "@/lib/s3";
import { generateReviewSummary } from "@/lib/review-summary";
import { getReviewerScope, canAccessTeamMember } from "@/lib/reviewer-scope";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    throw new Error("Not authorized.");
  }
}

// Admins can act on anyone; a manager (per reviewer-scope.ts) only on their
// own reports.
async function requireReviewAccess(teamMemberId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  const scope = await getReviewerScope(session);
  if (!canAccessTeamMember(scope, teamMemberId)) {
    throw new Error("Not authorized.");
  }
}

function requiredString(formData: FormData, field: string, label: string): string {
  const value = formData.get(field);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Enter ${label}.`);
  }
  return value.trim();
}

type ReviewLineItemInput = { category: string; competency: string; rating: string; comments: string };

function parseReviewLineItems(formData: FormData): ReviewLineItemInput[] {
  const raw = formData.get("lineItems");
  if (typeof raw !== "string" || !raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid review line items.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("Invalid review line items.");
  }

  return parsed
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .map((item) => ({
      category: String(item.category ?? "").trim(),
      competency: String(item.competency ?? "").trim(),
      rating: String(item.rating ?? "").trim(),
      comments: String(item.comments ?? "").trim(),
    }))
    .filter((item) => item.category && item.competency);
}

export async function createReview(formData: FormData) {
  const teamMemberId = Number(formData.get("teamMemberId"));
  if (!Number.isInteger(teamMemberId)) {
    throw new Error("Invalid team member.");
  }
  await requireReviewAccess(teamMemberId);

  const reviewDate = requiredString(formData, "reviewDate", "a review date");
  const reviewerName = requiredString(formData, "reviewerName", "the reviewer's name");
  const notesRaw = formData.get("notes");
  const notes = typeof notesRaw === "string" && notesRaw.trim() ? notesRaw.trim() : null;
  const lineItems = parseReviewLineItems(formData);

  await db.transaction(async (tx) => {
    const [created] = await tx.insert(reviews).values({ teamMemberId, reviewDate, reviewerName, notes }).returning({ id: reviews.id });

    if (lineItems.length > 0) {
      await tx.insert(reviewLineItems).values(
        lineItems.map((item, index) => ({
          reviewId: created.id,
          category: item.category,
          competency: item.competency,
          rating: (reviewRatingEnum.enumValues as readonly string[]).includes(item.rating)
            ? (item.rating as (typeof reviewRatingEnum.enumValues)[number])
            : null,
          comments: item.comments || null,
          sortOrder: index,
        }))
      );
    }
  });

  revalidatePath("/reviews");
}

export async function createDevelopmentPlan(formData: FormData) {
  const teamMemberId = Number(formData.get("teamMemberId"));
  if (!Number.isInteger(teamMemberId)) {
    throw new Error("Invalid team member.");
  }
  await requireReviewAccess(teamMemberId);

  const description = requiredString(formData, "description", "a description");
  const targetDateRaw = formData.get("targetDate");
  const targetDate = typeof targetDateRaw === "string" && targetDateRaw ? targetDateRaw : null;

  await db.insert(developmentPlans).values({ teamMemberId, description, targetDate });

  revalidatePath("/reviews");
}

export async function uploadTeamMemberDocument(formData: FormData) {
  const teamMemberId = Number(formData.get("teamMemberId"));
  if (!Number.isInteger(teamMemberId)) {
    throw new Error("Invalid team member.");
  }
  await requireReviewAccess(teamMemberId);

  const documentType = formData.get("documentType");
  if (typeof documentType !== "string" || !(teamDocumentTypeEnum.enumValues as readonly string[]).includes(documentType)) {
    throw new Error("Select a document type.");
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose a file to upload.");
  }

  const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
  const fileKey = `team/${teamMemberId}/documents/${crypto.randomUUID()}${ext ? `.${ext}` : ""}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  await s3.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: fileKey,
      Body: buffer,
      ContentType: file.type || "application/octet-stream",
    })
  );

  await db.insert(teamMemberDocuments).values({
    teamMemberId,
    documentType: documentType as (typeof teamDocumentTypeEnum.enumValues)[number],
    fileKey,
    fileName: file.name,
  });

  revalidatePath(`/reviews/${teamMemberId}`);
}

export async function deleteTeamMemberDocument(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) {
    throw new Error("Invalid document.");
  }

  const [doc] = await db.select().from(teamMemberDocuments).where(eq(teamMemberDocuments.id, id));
  if (!doc) {
    throw new Error("Document not found.");
  }
  await requireReviewAccess(doc.teamMemberId);

  await s3.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: doc.fileKey }));
  await db.delete(teamMemberDocuments).where(eq(teamMemberDocuments.id, id));

  revalidatePath(`/reviews/${doc.teamMemberId}`);
}

// Who manages whom is an org-structure decision, not something a manager
// should be able to set for themselves - admin-only, unlike the rest of this
// file's review/plan/document actions.
export async function setTeamMemberManager(teamMemberId: number, managerId: number | null) {
  await requireAdmin();

  if (!Number.isInteger(teamMemberId)) {
    throw new Error("Invalid team member.");
  }
  if (managerId === teamMemberId) {
    throw new Error("A team member can't manage themselves.");
  }

  await db.update(teamMembers).set({ managerId, updatedAt: new Date() }).where(eq(teamMembers.id, teamMemberId));

  revalidatePath(`/reviews/${teamMemberId}`);
}

export async function generateMemberSummary(teamMemberId: number): Promise<string> {
  if (!Number.isInteger(teamMemberId)) {
    throw new Error("Invalid team member.");
  }
  await requireReviewAccess(teamMemberId);

  const [[member], memberReviews, memberPlans, memberFeedback] = await Promise.all([
    db.select().from(teamMembers).where(eq(teamMembers.id, teamMemberId)),
    db.query.reviews.findMany({
      where: eq(reviews.teamMemberId, teamMemberId),
      with: { lineItems: true },
    }),
    db.select().from(developmentPlans).where(eq(developmentPlans.teamMemberId, teamMemberId)),
    db.select().from(expeditionFeedback).where(eq(expeditionFeedback.teamMemberId, teamMemberId)),
  ]);
  if (!member) {
    throw new Error("Team member not found.");
  }

  return generateReviewSummary({
    member: { name: member.name, surname: member.surname, role: member.role },
    reviews: memberReviews.map((r) => ({
      reviewDate: r.reviewDate,
      reviewerName: r.reviewerName,
      notes: r.notes,
      lineItems: r.lineItems
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => ({ category: item.category, competency: item.competency, rating: item.rating, comments: item.comments })),
    })),
    developmentPlans: memberPlans.map((p) => ({
      description: p.description,
      status: p.status,
      targetDate: p.targetDate,
    })),
    expeditionFeedback: memberFeedback.map((f) => ({
      ratedRole: f.ratedRole,
      expeditionName: f.expeditionName,
      rating: f.rating,
      positiveComments: f.positiveComments,
      improvementComments: f.improvementComments,
    })),
  });
}
