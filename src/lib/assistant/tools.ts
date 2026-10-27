import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { fromZonedTime } from "date-fns-tz";
import { SALON_TIMEZONE } from "@/lib/business-info";
import { BOOKING_WINDOW_DAYS } from "@/lib/dates";
import { embed } from "@/lib/assistant/embeddings";
import type { AssistantEvent } from "@/lib/assistant/chat-protocol";
import { formatSalon, salonDayKey, salonDayKeyOffset } from "@/lib/salon-time";
import { loadAvailableSlots } from "@/lib/slots";
import { createPublicClient } from "@/lib/supabase/public";

type ToolResult = Anthropic.Beta.BetaToolResultBlockParam;

/** How many passages one search hands to Claude. Enough to compare a few services, no more. */
const RESULTS_PER_SEARCH = 5;

/**
 * The two things Claude can do besides talk: read the studio's own information, and look at the
 * live calendar. Neither can change anything — booking stays on the booking page, where the
 * customer confirms their own details.
 *
 * Tool inputs are streamed as they're written (eager_input_streaming), which means the API no
 * longer validates them against the schema, so every input is checked here before it's used.
 */
export const ASSISTANT_TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "search_studio_info",
    description:
      "Search Silke Studio's own information: services with prices and durations, opening hours, address and contact details, the nail design catalogue, how booking and alterations work, and the booking terms (cancellation, lateness, payment, refunds). Returns the passages from the studio's website that best match. Search before answering any question about the studio; search again with different words if the results don't cover it.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "What to look for, as a short phrase in English, e.g. 'gel manicure price' or 'cancel within 24 hours'. Translate the customer's words if they wrote in another language.",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: "check_availability",
    description: `Look up free appointment start times on one day in the studio's live calendar, for one or more services booked together in one visit. Service ids come from search_studio_info: a service result's source is 'service:<id>'. Customers can book up to ${BOOKING_WINDOW_DAYS} days ahead, today included. Beauty treatments and alterations are booked separately, so don't mix them in one check.`,
    input_schema: {
      type: "object",
      properties: {
        service_ids: {
          type: "array",
          items: { type: "string" },
          description: "Ids of the services for this visit (1 to 5).",
        },
        date: {
          type: "string",
          description: "The day to check, as YYYY-MM-DD in the studio's local time.",
        },
        drop_off: {
          type: "boolean",
          description:
            "Alterations only: true to find a short hand-over slot for dropping clothes off, false to wait while the work is done. Always false for beauty treatments.",
        },
      },
      required: ["service_ids", "date", "drop_off"],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
];

export interface ToolContext {
  /** Every passage given to Claude in this request, by source id, so citations become links. */
  sources: Map<string, { title: string; url: string }>;
  emit: (event: AssistantEvent) => void;
}

export async function runAssistantTool(
  block: Anthropic.Beta.BetaToolUseBlock,
  context: ToolContext,
): Promise<ToolResult> {
  try {
    switch (block.name) {
      case "search_studio_info":
        return await searchStudioInfo(block, context);
      case "check_availability":
        return await checkAvailability(block, context);
      default:
        return failure(block, `There is no tool called ${block.name}.`);
    }
  } catch (error) {
    // A lookup that fails shouldn't end the conversation. Claude is told, and can apologise and
    // point to the phone number instead.
    console.error(`Assistant tool ${block.name} failed`, error);
    return failure(block, "This lookup isn't working right now. Suggest calling the studio.");
  }
}

async function searchStudioInfo(
  block: Anthropic.Beta.BetaToolUseBlock,
  { sources }: ToolContext,
): Promise<ToolResult> {
  const query = (block.input as { query?: unknown })?.query;
  if (typeof query !== "string" || !query.trim() || query.length > 300) {
    return invalidInput(block);
  }

  const [embedding] = await embed([query.trim()], "query");
  const { data, error } = await createPublicClient().rpc("match_assistant_chunks", {
    p_query_embedding: embedding,
    p_query_text: query.trim(),
    p_match_count: RESULTS_PER_SEARCH,
  });
  if (error) throw new Error(error.message);

  const passages = data ?? [];
  if (passages.length === 0) {
    return {
      type: "tool_result",
      tool_use_id: block.id,
      content: "Nothing in the studio's information matches that.",
    };
  }

  for (const passage of passages) {
    sources.set(passage.id, { title: passage.title, url: passage.url });
  }

  // Search result blocks let Claude cite the exact passage each sentence came from; those
  // citations are what the widget shows as sources under the answer.
  return {
    type: "tool_result",
    tool_use_id: block.id,
    content: passages.map((passage) => ({
      type: "search_result" as const,
      source: passage.id,
      title: passage.title,
      content: [{ type: "text" as const, text: passage.content }],
      citations: { enabled: true },
    })),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

async function checkAvailability(
  block: Anthropic.Beta.BetaToolUseBlock,
  { emit }: ToolContext,
): Promise<ToolResult> {
  const input = block.input as { service_ids?: unknown; date?: unknown; drop_off?: unknown };
  const rawIds = input?.service_ids;
  if (
    !Array.isArray(rawIds) ||
    rawIds.length === 0 ||
    rawIds.length > 5 ||
    typeof input.date !== "string" ||
    typeof input.drop_off !== "boolean"
  ) {
    return invalidInput(block);
  }

  // Accept the search result's source as-is ("service:<id>") as well as the bare id.
  const ids = rawIds.map((id) => (typeof id === "string" ? id.replace(/^service:/, "") : ""));
  if (!ids.every((id) => UUID.test(id))) {
    return failure(block, "Those aren't service ids. Search first and use a service result's id.");
  }

  const date = input.date;
  const noon = DAY.test(date) ? fromZonedTime(`${date}T12:00:00`, SALON_TIMEZONE) : null;
  if (!noon || Number.isNaN(noon.getTime()) || salonDayKey(noon) !== date) {
    return failure(block, "The date must be a real day written as YYYY-MM-DD.");
  }

  const now = new Date();
  const today = salonDayKey(now);
  const lastBookable = salonDayKeyOffset(now, BOOKING_WINDOW_DAYS - 1);
  if (date < today) return failure(block, `${date} has already passed; today is ${today}.`);
  if (date > lastBookable) {
    return result(block, {
      date,
      free_start_times: [],
      note: `Online booking only opens up to ${lastBookable}. For later dates, the customer can call the studio.`,
    });
  }

  const supabase = createPublicClient();
  const { data: services, error } = await supabase
    .from("services")
    .select("*")
    .in("id", ids)
    .eq("active", true);
  if (error) throw new Error(error.message);

  const chosen = ids.map((id) => services?.find((s) => s.id === id));
  if (chosen.some((s) => !s)) {
    return failure(block, "One of those services doesn't exist or isn't offered any more.");
  }
  const found = chosen.filter((s) => s !== undefined);
  const line = found[0].service_line;
  if (found.some((s) => s.service_line !== line)) {
    return failure(block, "Beauty treatments and alterations are booked separately.");
  }
  if (
    input.drop_off &&
    !found.every((s) => s.service_line === "tailoring" && s.dropoff_minutes != null)
  ) {
    return failure(block, "Drop off & collect is only for alterations that offer it.");
  }

  const slots = await loadAvailableSlots(
    supabase,
    ids,
    noon.toISOString(),
    undefined,
    input.drop_off ? "dropoff" : "appointment",
  );
  const times = slots.map((iso) => formatSalon(iso, "HH:mm"));

  if (times.length > 0) {
    // The wizard can't be pre-filled with a time yet, so the link opens it on the right part of
    // the menu and the customer picks the time they were just told about.
    const params = new URLSearchParams({ line, category: found[0].category });
    emit({ type: "booking", href: `/book?${params}` });
  }

  return result(block, {
    date,
    weekday: formatSalon(noon, "EEEE"),
    services: found.map((s) => s.name),
    booking_type: input.drop_off ? "drop off & collect" : "appointment",
    free_start_times: times,
    note:
      times.length === 0
        ? "No free times that day: the studio is closed or fully booked."
        : "Start times are local studio time. The customer books on the booking page.",
  });
}

function result(block: Anthropic.Beta.BetaToolUseBlock, value: object): ToolResult {
  return { type: "tool_result", tool_use_id: block.id, content: JSON.stringify(value) };
}

function failure(block: Anthropic.Beta.BetaToolUseBlock, message: string): ToolResult {
  return { type: "tool_result", tool_use_id: block.id, is_error: true, content: message };
}

/**
 * Streamed tool input can arrive cut short or malformed; returning it as an error lets Claude
 * see what it sent and try again, rather than acting on half an input.
 */
function invalidInput(block: Anthropic.Beta.BetaToolUseBlock): ToolResult {
  return failure(block, JSON.stringify({ INVALID_JSON: JSON.stringify(block.input) }));
}
