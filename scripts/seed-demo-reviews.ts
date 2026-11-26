import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { reviews, developmentPlans, expeditionFeedback } from "@/db/reviews-schema";

// One-off demo data for showing off the Reviews tab (performance reviews,
// development plans, expedition feedback) end-to-end. Replaces whatever is
// currently in team_members - cascading deletes clear out the old
// reviews/plans/feedback/documents tied to those rows too.
async function main() {
  await db.delete(teamMembers);

  const [alex, priya, jordan, maria, ben] = await db
    .insert(teamMembers)
    .values([
      { name: "Alex", surname: "Carter", role: "Expedition Lead", team: "Expeditions" },
      { name: "Priya", surname: "Shah", role: "Research Lead", team: "Research" },
      { name: "Jordan", surname: "Lee", role: "Land Support Lead", team: "Land Support" },
      { name: "Maria", surname: "Santos", role: "Boat Captain", team: "Expeditions" },
      { name: "Ben", surname: "Okafor", role: "Operations Lead", team: "Operations", reviewCadenceMonths: 6 },
    ])
    .returning({ id: teamMembers.id });

  await db.insert(reviews).values([
    {
      teamMemberId: alex.id,
      reviewDate: "2026-05-15",
      reviewerName: "David Oliver",
      notes: "Strong logistics planning this cycle; communication with the research team has improved noticeably.",
    },
    {
      teamMemberId: alex.id,
      reviewDate: "2026-10-05",
      reviewerName: "David Oliver",
      notes: "Continues to perform well under pressure. Took initiative organizing the resupply without prompting.",
    },
    {
      teamMemberId: priya.id,
      reviewDate: "2026-02-10",
      reviewerName: "Johan van der Westhuizen",
      notes: "Research protocol adherence is excellent, but reporting back to ops after fieldwork needs to be faster.",
    },
    {
      teamMemberId: jordan.id,
      reviewDate: "2026-07-25",
      reviewerName: "David Oliver",
      notes: "Vehicle fleet readiness was consistently high this quarter.",
    },
    {
      teamMemberId: ben.id,
      reviewDate: "2026-03-01",
      reviewerName: "Johan van der Westhuizen",
      notes: "Solid first half of the year managing the operations calendar.",
    },
    {
      teamMemberId: ben.id,
      reviewDate: "2026-09-01",
      reviewerName: "Johan van der Westhuizen",
      notes: "Operations scheduling has become noticeably smoother. Ready for more responsibility.",
    },
  ]);
  // Maria intentionally has no reviews yet - shows the "No review on record" status.

  await db.insert(developmentPlans).values([
    {
      teamMemberId: alex.id,
      description: "Complete advanced swift-water rescue certification",
      targetDate: "2026-06-01",
      status: "Complete",
    },
    {
      teamMemberId: alex.id,
      description: "Mentor two incoming expedition leads on logistics planning",
      targetDate: "2027-01-15",
      status: "Open",
    },
    {
      teamMemberId: priya.id,
      description: "Submit research findings within 5 working days of expedition end",
      status: "Open",
    },
    {
      teamMemberId: jordan.id,
      description: "Shadow fleet maintenance lead for one full service cycle",
      targetDate: "2026-08-01",
      status: "Complete",
    },
    {
      teamMemberId: jordan.id,
      description: "Take ownership of the TIP/IBDF paperwork pipeline",
      targetDate: "2026-12-15",
      status: "Open",
    },
    {
      teamMemberId: maria.id,
      description: "Complete onboarding checklist and safety induction",
      status: "Open",
    },
    {
      teamMemberId: ben.id,
      description: "Lead the annual operations budget review",
      targetDate: "2026-10-01",
      status: "Complete",
    },
    {
      teamMemberId: ben.id,
      description: "Design the new department-based access structure for the dashboard",
      targetDate: "2026-12-20",
      status: "Complete",
    },
  ]);

  await db.insert(expeditionFeedback).values([
    {
      teamMemberId: alex.id,
      rawName: "Alex Carter",
      ratedRole: "Expedition Lead",
      expeditionName: "Luanginga (Zam)",
      rating: 9,
      positiveComments: "Kept the whole team calm during the river-level change. Logistics were flawless.",
      improvementComments: "Could delegate radio check-ins more to the land support team.",
      respondentEmail: "demo-respondent@example.com",
      respondentRole: "Research Lead",
      submittedAt: new Date("2026-09-20T10:00:00Z"),
    },
    {
      teamMemberId: alex.id,
      rawName: "Alex Carter",
      ratedRole: "Expedition Lead",
      expeditionName: "Kafubu",
      rating: 8,
      positiveComments: "Clear briefings every morning, decisive during the weather delay.",
      improvementComments: null,
      respondentEmail: "demo-respondent2@example.com",
      respondentRole: "Second Researcher",
      submittedAt: new Date("2026-10-30T10:00:00Z"),
    },
    {
      teamMemberId: priya.id,
      rawName: "Priya Shah",
      ratedRole: "Research Lead",
      expeditionName: "Nyabarongo - Akagera",
      rating: 6,
      positiveComments: null,
      improvementComments: "Data collection was thorough but the final write-up took almost three weeks to arrive.",
      respondentEmail: "demo-respondent3@example.com",
      respondentRole: "Expedition Lead",
      submittedAt: new Date("2026-03-01T10:00:00Z"),
    },
    {
      teamMemberId: priya.id,
      rawName: "Priya Shah",
      ratedRole: "Research Lead",
      expeditionName: "Bioblitz 1 - Lisima",
      rating: null,
      positiveComments: "Great fieldcraft and species ID skills.",
      improvementComments: null,
      respondentEmail: "demo-respondent4@example.com",
      respondentRole: "Land Support Lead",
      submittedAt: new Date("2026-03-15T10:00:00Z"),
    },
    {
      teamMemberId: jordan.id,
      rawName: "Jordan Lee",
      ratedRole: "Expedition Lead",
      expeditionName: "Rugezi Marsh (wetland protocol)",
      rating: 7,
      positiveComments: "Stepped up to lead when the usual lead fell ill - handled it well.",
      improvementComments: "First time leading, understandably a little hesitant on tough calls.",
      respondentEmail: "demo-respondent5@example.com",
      respondentRole: "Research Lead",
      submittedAt: new Date("2026-08-05T10:00:00Z"),
    },
    {
      teamMemberId: maria.id,
      rawName: "Maria Santos",
      ratedRole: "Research Lead",
      expeditionName: "Cameia Recce",
      rating: 10,
      positiveComments: "Exceptional first expedition - sharp eye for wildlife signs and great team energy.",
      improvementComments: null,
      respondentEmail: "demo-respondent6@example.com",
      respondentRole: "Expedition Lead",
      submittedAt: new Date("2026-04-10T10:00:00Z"),
    },
    {
      teamMemberId: maria.id,
      rawName: "Maria Santos",
      ratedRole: "Expedition Lead",
      expeditionName: "Luena River Expedition",
      rating: 4,
      positiveComments: null,
      improvementComments: "Struggled with route-finding decisions under pressure - needs more experience before leading again solo.",
      respondentEmail: "demo-respondent7@example.com",
      respondentRole: "Storyteller",
      submittedAt: new Date("2026-05-20T10:00:00Z"),
    },
    {
      teamMemberId: ben.id,
      rawName: "Ben Okafor",
      ratedRole: "Expedition Lead",
      expeditionName: "Vaal River desktop recce",
      rating: 5,
      positiveComments: "Good on the admin side.",
      improvementComments: "Felt under-prepared for the on-the-ground logistics - more field time needed.",
      respondentEmail: "demo-respondent8@example.com",
      respondentRole: "Research Lead",
      submittedAt: new Date("2026-06-12T10:00:00Z"),
    },
    {
      teamMemberId: ben.id,
      rawName: "Ben Okafor",
      ratedRole: "Research Lead",
      expeditionName: "Orange River Storytelling Workshop",
      rating: 7,
      positiveComments: "Balanced the research and storytelling priorities well.",
      improvementComments: "Communication with the storyteller team could be tighter.",
      respondentEmail: "demo-respondent9@example.com",
      respondentRole: "Storyteller",
      submittedAt: new Date("2026-09-25T10:00:00Z"),
    },
    {
      teamMemberId: ben.id,
      rawName: "Ben Okafor",
      ratedRole: "Expedition Lead",
      expeditionName: "Luanginga (Ang)",
      rating: 9,
      positiveComments: "Excellent crisis management when the boat had engine trouble mid-river.",
      improvementComments: null,
      respondentEmail: "demo-respondent10@example.com",
      respondentRole: "Second Researcher",
      submittedAt: new Date("2026-07-19T10:00:00Z"),
    },
  ]);

  console.log("Seeded 5 demo team members with reviews, development plans, and expedition feedback.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => process.exit(0));
