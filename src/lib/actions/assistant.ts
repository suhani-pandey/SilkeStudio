"use server";

import { revalidatePath } from "next/cache";
import { runAction, UserError, type ActionResult } from "@/lib/action-result";
import { isAssistantConfigured } from "@/lib/assistant/config";
import { syncAssistantKnowledge, type SyncResult } from "@/lib/assistant/sync-knowledge";
import { createClient, getOwnerProfile } from "@/lib/supabase/server";

export type AssistantIndexStatus =
  | { state: "off" }
  | { state: "not-installed" }
  | { state: "ready"; passages: number; updatedAt: string | null };

/** What the dashboard shows about the chat assistant's knowledge. */
export async function getAssistantIndexStatus(): Promise<AssistantIndexStatus> {
  if (!isAssistantConfigured()) return { state: "off" };

  const supabase = await createClient();
  const { data, count, error } = await supabase
    .from("assistant_chunks")
    .select("updated_at", { count: "exact" })
    .order("updated_at", { ascending: false })
    .limit(1);

  // Most likely the migration hasn't been run yet.
  if (error) return { state: "not-installed" };
  return { state: "ready", passages: count ?? 0, updatedAt: data?.[0]?.updated_at ?? null };
}

/**
 * Rebuilds the assistant's knowledge from the live site. Edits to services, hours and designs do
 * this on their own; the button is for the first build, and for retrying if one of those failed.
 */
export async function rebuildAssistantKnowledge(): Promise<ActionResult<SyncResult>> {
  return runAction(async () => {
    if (!isAssistantConfigured()) {
      throw new UserError("Add ANTHROPIC_API_KEY and VOYAGE_API_KEY to turn the assistant on.");
    }
    const profile = await getOwnerProfile();
    if (profile?.role !== "owner") throw new UserError("Only the owner can do this.");

    const result = await syncAssistantKnowledge(await createClient());
    revalidatePath("/admin");
    return result;
  });
}
