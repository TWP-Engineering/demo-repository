"use client";

import { useTransition, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { generateMemberSummary } from "@/app/(protected)/reviews/actions";

export function AiSummaryCard({ teamMemberId }: { teamMemberId: number }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleGenerate() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await generateMemberSummary(teamMemberId);
        setSummary(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">AI Summary</h2>
        <Button variant="outline" size="sm" disabled onClick={handleGenerate}>
          <Sparkles className="size-3.5" /> {isPending ? "Generating…" : summary ? "Regenerate" : "Generate Summary"}
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">Disabled for now for testing.</p>
      {error && <p className="text-destructive text-sm">{error}</p>}
      {summary && <p className="text-sm whitespace-pre-wrap">{summary}</p>}
    </Card>
  );
}
