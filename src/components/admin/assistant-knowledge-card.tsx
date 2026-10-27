"use client";

import { useTransition } from "react";
import { Loader2, MessageCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { rebuildAssistantKnowledge, type AssistantIndexStatus } from "@/lib/actions/assistant";
import { formatSalon } from "@/lib/salon-time";

/**
 * The chat assistant's knowledge, at a glance. It normally keeps itself up to date — every edit
 * to services, hours or designs refreshes it — so the button is for the very first build and for
 * retrying after a refresh that failed.
 */
export function AssistantKnowledgeCard({ status }: { status: AssistantIndexStatus }) {
  const [isPending, startTransition] = useTransition();

  function rebuild() {
    startTransition(async () => {
      const result = await rebuildAssistantKnowledge();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const { total, embedded, removed } = result.data;
      toast.success(
        embedded === 0 && removed === 0
          ? `Already up to date — ${total} passages.`
          : `Updated ${embedded} of ${total} passages${removed ? `, removed ${removed}` : ""}.`,
      );
    });
  }

  return (
    <Card className="border-border/60">
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-accent flex size-10 shrink-0 items-center justify-center rounded-full">
            <MessageCircle className="text-accent-foreground size-4.5" />
          </div>
          <div>
            <p className="font-medium">Ask the studio</p>
            <p className="text-muted-foreground text-sm">{describe(status)}</p>
          </div>
        </div>
        {status.state === "ready" && (
          <Button variant="outline" onClick={rebuild} disabled={isPending}>
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            {status.passages === 0 ? "Build knowledge" : "Rebuild"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function describe(status: AssistantIndexStatus): string {
  switch (status.state) {
    case "off":
      return "Off. Add ANTHROPIC_API_KEY and VOYAGE_API_KEY to turn on the chat assistant.";
    case "not-installed":
      return "Run supabase/add-assistant.sql in the Supabase SQL editor first.";
    case "ready":
      return status.passages === 0
        ? "Not built yet. The chat can't answer until it is."
        : `Knows ${status.passages} passages from your site${
            status.updatedAt
              ? `, last updated ${formatSalon(status.updatedAt, "d MMM 'at' HH:mm")}`
              : ""
          }.`;
  }
}
