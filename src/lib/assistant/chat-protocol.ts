/**
 * What the chat widget and /api/assistant say to each other. Shared by both sides, so it holds
 * no server-only code.
 *
 * The widget sends the conversation so far as plain text. The server answers with one JSON
 * object per line (NDJSON), which the widget can render as each line arrives.
 */

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export type AssistantEvent =
  /** The next piece of the answer. */
  | { type: "text"; text: string }
  /** The assistant is looking something up; shown while there's nothing to read yet. */
  | { type: "status"; status: "searching" | "checking" }
  /** A page the answer was drawn from, shown under it. */
  | { type: "source"; title: string; url: string }
  /** Free times were found; offer a way straight into booking. */
  | { type: "booking"; href: string }
  | { type: "error"; message: string }
  | { type: "done" };

export const CHAT_LIMITS = {
  /** Older turns are dropped; a salon question rarely needs more context than this. */
  maxTurns: 20,
  maxUserChars: 1000,
  maxAssistantChars: 4000,
} as const;

export type ParsedChatRequest = { ok: true; turns: ChatTurn[] } | { ok: false; error: string };

/**
 * Checks a request from the widget. Anything the browser sends is untrusted: roles are limited to
 * user and assistant (no injected system instructions), lengths are capped, and the conversation
 * must end on the customer's question.
 */
export function parseChatRequest(body: unknown): ParsedChatRequest {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw)) return { ok: false, error: "messages must be an array" };

  const turns: ChatTurn[] = [];
  for (const item of raw) {
    const role = (item as { role?: unknown })?.role;
    const content = (item as { content?: unknown })?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return { ok: false, error: "each message needs a user or assistant role and text content" };
    }
    const text = content.trim();
    if (!text) continue;
    if (role === "user" && text.length > CHAT_LIMITS.maxUserChars) {
      return { ok: false, error: "message too long" };
    }
    turns.push({
      role,
      content: role === "assistant" ? text.slice(0, CHAT_LIMITS.maxAssistantChars) : text,
    });
  }

  const recent = turns.slice(-CHAT_LIMITS.maxTurns);
  // The API needs the conversation to open with the customer, so a cut that lands on an answer
  // drops that answer too.
  while (recent.length > 0 && recent[0].role !== "user") recent.shift();

  if (recent.length === 0) return { ok: false, error: "no question" };
  if (recent[recent.length - 1].role !== "user") {
    return { ok: false, error: "the last message must be the customer's" };
  }
  return { ok: true, turns: recent };
}

/**
 * Splits a growing NDJSON buffer into complete events, returning whatever partial line is left
 * over to be completed by the next chunk.
 */
export function readEvents(buffer: string): { events: AssistantEvent[]; rest: string } {
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  const events: AssistantEvent[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line) as AssistantEvent);
    } catch {
      // A malformed line is skipped rather than ending the whole answer.
    }
  }
  return { events, rest };
}
