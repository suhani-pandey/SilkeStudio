import "server-only";

import { fetchWithRetry, type RetryOptions } from "@/lib/fetch-retry";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "@/lib/assistant/config";

const VOYAGE_URL = "https://api.voyageai.com/v1/embeddings";

/** Voyage takes up to 1,000 texts a request; the whole knowledge base is a fraction of that. */
const BATCH_SIZE = 128;

/**
 * Voyage embeds a question and a passage slightly differently, so that a short question lands
 * near the longer passage that answers it rather than near other short questions.
 */
export type EmbeddingPurpose = "query" | "document";

// A customer is waiting on a question; a rebuild runs in the background and can afford patience.
const RETRY: Record<EmbeddingPurpose, RetryOptions> = {
  query: { timeoutMs: 4000, budgetMs: 6000 },
  document: { timeoutMs: 15_000, budgetMs: 40_000 },
};

interface VoyageResponse {
  data?: { embedding: number[]; index: number }[];
}

export async function embed(texts: string[], purpose: EmbeddingPurpose): Promise<number[][]> {
  const apiKey = process.env.VOYAGE_API_KEY;
  if (!apiKey) throw new Error("VOYAGE_API_KEY is not set");

  const embeddings: number[][] = [];

  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const batch = texts.slice(start, start + BATCH_SIZE);
    const response = await fetchWithRetry(
      VOYAGE_URL,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          input: batch,
          model: EMBEDDING_MODEL,
          input_type: purpose,
          output_dimension: EMBEDDING_DIMENSIONS,
        }),
      },
      RETRY[purpose],
    );

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      throw new Error(`Voyage embeddings failed (${response.status}): ${detail}`);
    }

    const body = (await response.json()) as VoyageResponse;
    const data = [...(body.data ?? [])].sort((a, b) => a.index - b.index);
    if (data.length !== batch.length) {
      throw new Error(`Voyage returned ${data.length} embeddings for ${batch.length} texts`);
    }
    for (const item of data) {
      if (item.embedding.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(`Voyage returned a ${item.embedding.length}-dimension embedding`);
      }
      embeddings.push(item.embedding);
    }
  }

  return embeddings;
}
