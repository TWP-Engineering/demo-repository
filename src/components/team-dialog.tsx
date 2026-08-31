"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addTeamMember,
  deactivateTeamMember,
  reactivateTeamMember,
  sendPasswordResetLink,
} from "@/app/(protected)/team-actions";

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned: boolean | null;
};

function AddMemberForm({
  onAdded,
}: {
  onAdded: (result: { email: string; temporaryPassword: string }) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim()) {
      setError("Enter a name and email.");
      return;
    }

    const formData = new FormData();
    formData.set("name", name);
    formData.set("email", email);

    startTransition(async () => {
      try {
        const result = await addTeamMember(formData);
        onAdded(result);
        setName("");
        setEmail("");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add colleague.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border-b pb-3">
      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-1">
          <label className="text-muted-foreground text-xs">Name</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Colleague's name"
          />
        </div>
        <div className="flex-1 space-y-1">
          <label className="text-muted-foreground text-xs">Email</label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </div>
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Adding..." : "Add"}
        </Button>
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </form>
  );
}

function MemberRow({
  member,
  currentUserId,
}: {
  member: TeamMember;
  currentUserId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [isSendingReset, startResetTransition] = useTransition();
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const isSelf = member.id === currentUserId;

  function toggleActive() {
    setError(null);
    startTransition(async () => {
      try {
        if (member.banned) {
          await reactivateTeamMember(member.id);
        } else {
          await deactivateTeamMember(member.id);
        }
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Update failed.");
      }
    });
  }

  function sendResetLink() {
    setResetError(null);
    setResetSent(false);
    startResetTransition(async () => {
      try {
        await sendPasswordResetLink(member.email);
        setResetSent(true);
      } catch (err) {
        setResetError(err instanceof Error ? err.message : "Could not send reset link.");
      }
    });
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b py-2 last:border-0">
      <div className="min-w-0">
        <div className="text-sm font-medium">
          {member.name}
          {isSelf && <span className="text-muted-foreground font-normal"> (you)</span>}
        </div>
        <div className="text-muted-foreground truncate text-xs">{member.email}</div>
        {error && <div className="text-destructive text-xs">{error}</div>}
        {resetError && <div className="text-destructive text-xs">{resetError}</div>}
        {resetSent && <div className="text-xs text-emerald-600">Reset link sent.</div>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        <Badge variant="secondary">{member.role ?? "user"}</Badge>
        {member.banned ? (
          <Badge variant="destructive">Deactivated</Badge>
        ) : (
          <Badge className="bg-emerald-600 text-white">Active</Badge>
        )}
        {!isSelf && !member.banned && (
          <Button
            variant="outline"
            size="sm"
            disabled={isSendingReset}
            onClick={sendResetLink}
          >
            {isSendingReset ? "..." : "Send Reset Link"}
          </Button>
        )}
        {!isSelf && (
          <Button
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={toggleActive}
          >
            {isPending ? "..." : member.banned ? "Reactivate" : "Deactivate"}
          </Button>
        )}
      </div>
    </div>
  );
}

export function TeamDialog({
  members,
  currentUserId,
}: {
  members: TeamMember[];
  currentUserId: string;
}) {
  const [open, setOpen] = useState(false);
  const [newAccount, setNewAccount] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) setNewAccount(null);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Users className="size-4" />
          Team
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Team Members</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <AddMemberForm onAdded={setNewAccount} />
          {newAccount && (
            <div className="bg-muted space-y-1 rounded-md px-3 py-2 text-sm">
              <p className="font-medium">Account created for {newAccount.email}</p>
              <p className="text-muted-foreground text-xs">
                Temporary password - share it with them now, it won&apos;t be shown
                again:
              </p>
              <code className="bg-background block rounded px-2 py-1 font-mono text-sm">
                {newAccount.temporaryPassword}
              </code>
              <p className="text-muted-foreground text-xs">
                They should sign in and set their own password using the Change
                Password option.
              </p>
            </div>
          )}
          <div>
            {members.map((m) => (
              <MemberRow key={m.id} member={m} currentUserId={currentUserId} />
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
