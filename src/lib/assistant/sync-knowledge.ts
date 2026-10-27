import "server-only";

import { createHash } from "node:crypto";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { EMBEDDING_MODEL, isAssistantConfigured } from "@/lib/assistant/config";
import { embed } from "@/lib/assistant/embeddings";
import { buildKnowledgeChunks, type KnowledgeChunk } from "@/lib/assistant/knowledge";
import { createClient } from "@/lib/supabase/server";

export interface SyncResult {
  /** Passages in the index after the sync. */
  total: number;
  /** New or changed passages that had to be embedded. */
  embedded: number;
  /** Passages for things that no longer exist (a deleted service, say). */
  removed: number;
}

/**
 * Brings the assistant's index in line with the live site.
 *
 * Every passage is rebuilt from the database, but only the ones whose text actually changed are
 * sent to Voyage, so editing one price costs one embedding rather than the whole menu.
 *
 * Writes go through row-level security, so this needs the owner's own session.
 */
export async function syncAssistantKnowledge(
  supabase: SupabaseClient<Database>,
): Promise<SyncResult> {
  const [services, hours, designs, existing] = await Promise.all([
    supabase.from("services").select("*").eq("active", true).order("sort_order"),
    supabase.from("business_hours").select("*").order("day_of_week"),
    supabase.from("nail_designs").select("*").eq("active", true).order("sort_order"),
    supabase.from("assistant_chunks").select("id, content_hash"),
  ]);

  if (services.error) throw new Error(services.error.message);
  if (hours.error) throw new Error(hours.error.message);
  if (existing.error) throw new Error(existing.error.message);
  // The design catalogue is optional; a database without it still gets everything else.
  if (designs.error)
    console.error("Assistant sync: nail designs unavailable", designs.error.message);

  const chunks = buildKnowledgeChunks({
    services: services.data ?? [],
    hours: hours.data ?? [],
    designs: designs.data ?? [],
  });

  const known = new Map((existing.data ?? []).map((row) => [row.id, row.content_hash]));
  const hashed = chunks.map((chunk) => ({ chunk, hash: chunkHash(chunk) }));
  const changed = hashed.filter(({ chunk, hash }) => known.get(chunk.id) !== hash);

  if (changed.length > 0) {
    const vectors = await embed(
      changed.map(({ chunk }) => embeddingText(chunk)),
      "document",
    );
    const { error } = await supabase.from("assistant_chunks").upsert(
      changed.map(({ chunk, hash }, i) => ({
        ...chunk,
        content_hash: hash,
        embedding: vectors[i],
        updated_at: new Date().toISOString(),
      })),
    );
    if (error) throw new Error(error.message);
  }

  const current = new Set(chunks.map((c) => c.id));
  const stale = [...known.keys()].filter((id) => !current.has(id));
  if (stale.length > 0) {
    const { error } = await supabase.from("assistant_chunks").delete().in("id", stale);
    if (error) throw new Error(error.message);
  }

  return { total: chunks.length, embedded: changed.length, removed: stale.length };
}

/**
 * Re-syncs once the owner's edit has been saved and the page has responded, so saving a service
 * never waits on Voyage. A failure is logged, not shown: the edit itself succeeded, and the
 * dashboard's Rebuild button is there to retry.
 */
export function refreshAssistantKnowledgeLater() {
  if (!isAssistantConfigured()) return;

  after(async () => {
    try {
      await syncAssistantKnowledge(await createClient());
    } catch (error) {
      console.error("Assistant knowledge refresh failed", error);
    }
  });
}

/** The title goes in too, so a passage is found by the name of what it describes. */
function embeddingText(chunk: KnowledgeChunk): string {
  return `${chunk.title}\n${chunk.content}`;
}

function chunkHash(chunk: KnowledgeChunk): string {
  return createHash("sha256")
    .update(JSON.stringify([EMBEDDING_MODEL, chunk.kind, chunk.title, chunk.url, chunk.content]))
    .digest("hex");
}
