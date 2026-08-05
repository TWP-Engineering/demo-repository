import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { asc } from "drizzle-orm";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TeamTable } from "@/components/team-table";
import { AddTeamMemberDialog } from "@/components/add-team-member-dialog";

export default async function TeamOverviewPage() {
  const members = await db
    .select()
    .from(teamMembers)
    .orderBy(asc(teamMembers.surname), asc(teamMembers.name));

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Team Overview</h1>
          <p className="text-muted-foreground text-sm">
            The Wilderness Project Team
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Team</CardTitle>
            <CardAction>
              <AddTeamMemberDialog />
            </CardAction>
          </CardHeader>
          <CardContent>
            <TeamTable members={members} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
