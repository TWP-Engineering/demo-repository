import "server-only";
import { generateText } from "ai";
import { serverEnv } from "@/env/server";
import { formatDisplayDate } from "@/lib/utils";

// Small, fast model - this is a short internal summary, not a task that
// needs a frontier model. Swap here if quality isn't good enough in practice.
const SUMMARY_MODEL = "anthropic/claude-haiku-5-5";

export type ReviewSummaryInput = {
  member: { name: string; surname: string; role: string | null };
  reviews: Array<{
    reviewDate: string;
    reviewerName: string;
    notes: string | null;
    lineItems: Array<{ category: string; competency: string; rating: string | null; comments: string | null }>;
  }>;
  developmentPlans: Array<{ description: string; status: string; targetDate: string | null }>;
  expeditionFeedback: Array<{
    ratedRole: string;
    expeditionName: string;
    rating: number | null;
    positiveComments: string | null;
    improvementComments: string | null;
  }>;
};

export async function generateReviewSummary(input: ReviewSummaryInput): Promise<string> {
  if (!serverEnv.AI_GATEWAY_API_KEY) {
    throw new Error("AI summary isn't configured yet - add AI_GATEWAY_API_KEY to .env.");
  }
  if (input.reviews.length === 0 && input.developmentPlans.length === 0 && input.expeditionFeedback.length === 0) {
    throw new Error("There's nothing to summarize yet - add a review, development plan, or expedition feedback first.");
  }

  const { text } = await generateText({
    model: SUMMARY_MODEL,
    prompt: buildPrompt(input),
  });

  return text;
}

function buildPrompt({ member, reviews, developmentPlans, expeditionFeedback }: ReviewSummaryInput): string {
  const reviewLines = reviews.length
    ? reviews
        .map((r) => {
          const header = `- ${formatDisplayDate(r.reviewDate)} by ${r.reviewerName}: ${r.notes || "(no overall notes recorded)"}`;
          const itemLines = r.lineItems
            .map((item) => `    - ${item.category} / ${item.competency}: ${item.rating ?? "no rating"} - ${item.comments || "(no comment)"}`)
            .join("\n");
          return itemLines ? `${header}\n${itemLines}` : header;
        })
        .join("\n")
    : "(none on record)";

  const planLines = developmentPlans.length
    ? developmentPlans
        .map((p) => `- [${p.status}] ${p.description}${p.targetDate ? ` (target: ${formatDisplayDate(p.targetDate)})` : ""}`)
        .join("\n")
    : "(none on record)";

  const feedbackLines = expeditionFeedback.length
    ? expeditionFeedback
        .map((f) => {
          const rating = f.rating !== null ? `${f.rating}/10` : "no rating given";
          const comments = [f.positiveComments, f.improvementComments].filter(Boolean).join(" ");
          return `- ${f.expeditionName} (as ${f.ratedRole}, rated ${rating}): ${comments || "(no comments recorded)"}`;
        })
        .join("\n")
    : "(none on record)";

  return [
    "You are summarizing an internal staff performance record for that person's manager.",
    "Write a concise plain-language summary (3-6 sentences) covering their review history, development plan status, and any post-expedition feedback.",
    "Only use the facts given below - never invent reviewers, dates, ratings, expeditions, or outcomes that aren't present.",
    "",
    `Team member: ${member.name} ${member.surname}${member.role ? ` (${member.role})` : ""}`,
    "",
    "Performance reviews:",
    reviewLines,
    "",
    "Development plan:",
    planLines,
    "",
    "Post-expedition feedback:",
    feedbackLines,
  ].join("\n");
}
