import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { businessInfo } from "@/lib/business-info";
import { ASSISTANT_MODEL, isAssistantConfigured } from "@/lib/assistant/config";
import {
  parseChatRequest,
  type AssistantEvent,
  type ChatTurn,
} from "@/lib/assistant/chat-protocol";
import { contextNote, SYSTEM_PROMPT } from "@/lib/assistant/prompt";
import { ASSISTANT_TOOLS, runAssistantTool, type ToolContext } from "@/lib/assistant/tools";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getLocale, getT } from "@/lib/i18n/server";
import { salonDayKey } from "@/lib/salon-time";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * "Ask the studio": answers a customer's question, streamed back as it's written.
 *
 * Retrieval here is agentic: rather than searching once up front, Claude is given a search tool
 * and decides what to look up — and can rephrase a follow-up like "how much is that one?" into a
 * search that makes sense on its own, which a single up-front search of the raw question can't.
 *
 * One request can take several rounds: Claude searches, maybe checks the calendar, then writes
 * the answer. Each round is a streamed API call; tool results are added to the conversation and
 * the next round picks up from there.
 */
export const maxDuration = 60;

/** Lookups allowed before Claude has to answer with what it has found. */
const MAX_TOOL_ROUNDS = 4;

/**
 * Claude Opus 5.5 runs safety classifiers that can decline a request. With this beta a declined
 * request is re-run server-side on the model Anthropic recommends for that case, instead of
 * coming back as a refusal. A salon chat is very unlikely to trip one, but a false positive
 * should cost an answer from another model, not an error.
 */
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

type AssistantCopy = Dictionary["assistant"];

export async function POST(request: Request) {
  const t = (await getT()).assistant;
  const callUs = (message: string) => `${message} ${businessInfo.phone}.`;

  if (!isAssistantConfigured()) {
    return Response.json({ error: callUs(t.unavailable) }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body" }, { status: 400 });
  }
  const parsed = parseChatRequest(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  // Checked before any money is spent. If the check itself fails the chat stays shut rather than
  // running without a limit.
  const { data: allowed, error } = await createPublicClient().rpc("claim_assistant_turn", {
    p_client_hash: clientHash(request),
  });
  if (error) {
    console.error("Assistant usage check failed", error.message);
    return Response.json({ error: callUs(t.unavailable) }, { status: 503 });
  }
  if (!allowed) return Response.json({ error: callUs(t.busy) }, { status: 429 });

  const locale = await getLocale();
  const abort = new AbortController();
  // A customer closing the chat mid-answer stops the generation they'd no longer see.
  request.signal.addEventListener("abort", () => abort.abort());

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const emit = (event: AssistantEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false;
        }
      };

      try {
        await answer(parsed.turns, locale, t, emit, abort.signal);
      } catch (error) {
        if (!abort.signal.aborted) {
          console.error("Assistant reply failed", error);
          emit({ type: "error", message: callUs(isBusy(error) ? t.busy : t.error) });
        }
      } finally {
        emit({ type: "done" });
        open = false;
        try {
          controller.close();
        } catch {
          // Already closed by the browser going away.
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function answer(
  turns: ChatTurn[],
  locale: Locale,
  t: AssistantCopy,
  emit: (event: AssistantEvent) => void,
  signal: AbortSignal,
) {
  const client = new Anthropic();
  const context: ToolContext = { sources: new Map(), emit };
  const cited = new Set<string>();

  // The browser keeps only the text of earlier turns, so earlier searches and reasoning aren't
  // replayed — each question starts its own lookups. Today's date goes after the question as a
  // system message, so the system prompt stays byte-for-byte the same and stays cached.
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...turns.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: "system", content: contextNote(locale) },
  ];

  let unparseableRetries = 0;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const stream = client.beta.messages.stream(
      {
        model: ASSISTANT_MODEL,
        // Thinking counts toward this too. Replies are a few sentences; this leaves ample room
        // while capping what one question can cost.
        max_tokens: 4096,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        // Answers come from search results rather than long reasoning, so low effort keeps the
        // wait short without hurting them.
        output_config: { effort: "low" },
        system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
        tools: ASSISTANT_TOOLS,
        // Out of lookups: answer from what has been found.
        tool_choice: round === MAX_TOOL_ROUNDS ? { type: "none" } : { type: "auto" },
        // Caches the conversation so far, so the next round of this answer re-reads it cheaply.
        cache_control: { type: "ephemeral" },
        messages,
      },
      { signal },
    );

    let wroteText = false;
    let message: Anthropic.Beta.BetaMessage;
    try {
      for await (const event of stream) {
        if (event.type === "content_block_start" && event.content_block.type === "tool_use") {
          emit({
            type: "status",
            status: event.content_block.name === "check_availability" ? "checking" : "searching",
          });
        } else if (event.type === "content_block_delta") {
          if (event.delta.type === "text_delta") {
            wroteText = true;
            emit({ type: "text", text: event.delta.text });
          } else if (
            event.delta.type === "citations_delta" &&
            event.delta.citation.type === "search_result_location"
          ) {
            const id = event.delta.citation.source;
            const source = context.sources.get(id);
            if (source && !cited.has(id)) {
              cited.add(id);
              emit({ type: "source", ...source });
            }
          }
        }
      }
      message = await stream.finalMessage();
      unparseableRetries = 0;
    } catch (error) {
      // Tool input is streamed as it's written, so a call can arrive as JSON that won't parse.
      // If nothing has reached the customer yet, the round is simply asked again. API errors are
      // real failures and go up, as does anything after text has already been shown.
      if (
        error instanceof Anthropic.APIError ||
        signal.aborted ||
        wroteText ||
        unparseableRetries >= 2
      ) {
        throw error;
      }
      unparseableRetries++;
      round--;
      continue;
    }

    if (message.stop_reason === "refusal") {
      if (!wroteText) emit({ type: "text", text: `${t.refused} ${businessInfo.phone}.` });
      return;
    }

    const content = replayable(message.content);
    const toolCalls = content.filter(
      (block): block is Anthropic.Beta.BetaToolUseBlock => block.type === "tool_use",
    );
    // Anything other than a request for tools ends the answer. A tool call cut off by
    // max_tokens may parse as a valid but truncated input, so it isn't run.
    if (message.stop_reason !== "tool_use" || toolCalls.length === 0) return;

    messages.push({ role: "assistant", content });
    const results = await Promise.all(toolCalls.map((call) => runAssistantTool(call, context)));
    // All results go back in one message, so Claude keeps making independent lookups in parallel.
    messages.push({ role: "user", content: results });
  }
}

/**
 * The assistant's turn as it goes back to the API for the next round: normally exactly as
 * received, thinking blocks included, since they have to come back unchanged.
 *
 * The exception is a fallback partway through the answer (see FALLBACK_BETA). Reasoning and tool
 * calls from before the switch belong to the model that declined, so only its text is kept.
 */
function replayable(content: Anthropic.Beta.BetaContentBlock[]) {
  const boundary = content.findLastIndex((block) => block.type === "fallback");
  if (boundary === -1) return content;
  return content.filter(
    (block, i) => i > boundary || block.type === "text" || block.type === "fallback",
  );
}

function isBusy(error: unknown): boolean {
  // 429: rate limited. 529: the API is overloaded. Both pass; neither is the customer's fault.
  return error instanceof Anthropic.APIError && (error.status === 429 || error.status === 529);
}

/**
 * Who is asking, for the usage limit. The IP address is hashed together with the date, so the raw
 * address is never stored and the value can't be followed from one day to the next.
 */
function clientHash(request: Request): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return createHash("sha256")
    .update(`${ip}|${salonDayKey(new Date())}`)
    .digest("hex");
}
