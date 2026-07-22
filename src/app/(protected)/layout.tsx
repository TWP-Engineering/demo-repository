import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/");
  }

  return (
    <div>
      <div className="flex items-center justify-end gap-3 border-b px-6 py-3 md:px-10">
        <span className="text-muted-foreground text-sm">
          {session.user.email}
        </span>
        <ThemeToggle />
        <SignOutButton />
      </div>
      {children}
    </div>
  );
}
