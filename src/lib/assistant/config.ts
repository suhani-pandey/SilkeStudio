import "server-only";

/**
 * "Ask the studio" — the chat assistant on the public site.
 *
 * Two services do the work: Voyage AI turns text into embeddings so questions can be matched to
 * the studio's own information, and Claude writes the answers from what that search finds. Both
 * keys are needed; without them the chat button simply isn't shown.
 */
export function isAssistantConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY && process.env.VOYAGE_API_KEY);
}

export const ASSISTANT_MODEL = "claude-opus-5-5";

/**
 * Multilingual, so a question typed in Danish still finds a passage written in English. Changing
 * the model changes every embedding, so the knowledge hash includes it and the next rebuild
 * re-embeds everything.
 */
export const EMBEDDING_MODEL = "voyage-4";

/** Must match the vector(1024) column in supabase/add-assistant.sql. */
export const EMBEDDING_DIMENSIONS = 1024;
