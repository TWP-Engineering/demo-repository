import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ChangePasswordDialog } from "@/components/change-password-dialog";
import { TeamDialog } from "@/components/team-dialog";
import { AppSidebar } from "@/components/app-sidebar";
import { getReviewerScope } from "@/lib/reviewer-scope";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/");
  }

  const isAdmin = session.user.role === "admin";
  const scope = isAdmin ? null : await getReviewerScope(session);
  const isManager = scope?.kind === "manager";

  const teamMembers = isAdmin
    ? (
        await auth.api.listUsers({
          query: { sortBy: "createdAt", sortDirection: "asc", limit: 100 },
          headers: await headers(),
        })
      ).users
    : [];

  return (
    <div className="flex min-h-screen">
      <AppSidebar isAdmin={isAdmin} isManager={isManager} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-end gap-3 border-b px-6 py-3 md:px-10">
          <span className="text-muted-foreground text-sm">
            {session.user.email}
          </span>
          {isAdmin && (
            <TeamDialog members={teamMembers} currentUserId={session.user.id} />
          )}
          <ChangePasswordDialog />
          <ThemeToggle />
          <SignOutButton />
        </div>
        {children}
      </div>
    </div>
  );
}
