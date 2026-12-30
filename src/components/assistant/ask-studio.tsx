"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, CalendarPlus, MessageCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  CHAT_LIMITS,
  readEvents,
  type AssistantEvent,
  type ChatTurn,
} from "@/lib/assistant/chat-protocol";
import { businessInfo } from "@/lib/business-info";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

interface ChatMessage extends ChatTurn {
  sources?: { title: string; url: string }[];
  bookingHref?: string;
  error?: boolean;
}

type Status = "thinking" | "searching" | "checking";

/** Per tab, so a conversation survives moving between pages but not closing the site. */
const STORAGE_KEY = "silke_assistant_chat";
const MAX_SOURCES = 4;

function loadSaved(): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/**
 * "Ask the studio": a chat that answers from the studio's own information and can look up free
 * times. The answer streams in as it's written, with the pages it came from underneath.
 *
 * Hidden on the booking page, where its button would sit on top of the wizard's Continue bar —
 * and someone already booking has found what they came for.
 */
export function AskStudio({ t }: { t: Dictionary["assistant"] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(loadSaved);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pending = status !== null;

  useEffect(() => {
    if (pending) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Private browsing or storage full: the chat still works, it just won't be remembered.
    }
  }, [messages, pending]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status, open]);

  if (pathname.startsWith("/book")) return null;

  function updateLast(change: (message: ChatMessage) => ChatMessage) {
    setMessages((prev) => [...prev.slice(0, -1), change(prev[prev.length - 1])]);
  }

  function fail(message: string) {
    updateLast((last) => ({
      ...last,
      content: last.content ? `${last.content}\n\n${message}` : message,
      error: true,
    }));
  }

  async function ask(text: string) {
    const question = text.trim();
    if (!question || pending) return;

    // Earlier failures aren't part of the conversation; the server only needs real turns.
    const history: ChatTurn[] = [
      ...messages
        .filter((m) => !m.error && m.content)
        .map(({ role, content }) => ({ role, content })),
      { role: "user", content: question },
    ];
    setMessages((prev) => [
      ...prev,
      { role: "user", content: question },
      { role: "assistant", content: "" },
    ]);
    setInput("");
    setStatus("thinking");

    let received = false;
    // Set when a lookup starts after some text, so what's written next starts a new paragraph.
    let breakBeforeNext = false;

    const apply = (event: AssistantEvent) => {
      switch (event.type) {
        case "text": {
          const prefix = breakBeforeNext ? "\n\n" : "";
          breakBeforeNext = false;
          received = true;
          setStatus("thinking");
          updateLast((last) => ({
            ...last,
            content: last.content ? last.content + prefix + event.text : event.text.trimStart(),
          }));
          break;
        }
        case "status":
          setStatus(event.status);
          breakBeforeNext = true;
          break;
        case "source":
          updateLast((last) => {
            const sources = last.sources ?? [];
            if (sources.length >= MAX_SOURCES || sources.some((s) => s.title === event.title)) {
              return last;
            }
            return { ...last, sources: [...sources, { title: event.title, url: event.url }] };
          });
          break;
        case "booking":
          updateLast((last) => ({ ...last, bookingHref: event.href }));
          break;
        case "error":
          received = true;
          fail(event.message);
          break;
      }
    };

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });

      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        received = true;
        fail(body?.error ?? `${t.error} ${businessInfo.phone}.`);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const { events, rest } = readEvents(buffer + decoder.decode(value, { stream: true }));
        buffer = rest;
        events.forEach(apply);
      }
      readEvents(`${buffer}\n`).events.forEach(apply);

      if (!received) fail(`${t.error} ${businessInfo.phone}.`);
    } catch {
      fail(`${t.error} ${businessInfo.phone}.`);
    } finally {
      setStatus(null);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter adds a line; never mid-composition (Japanese, Chinese input).
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void ask(input);
    }
  }

  const statusText = {
    thinking: t.thinking,
    searching: t.searching,
    checking: t.checking,
  } satisfies Record<Status, string>;
  const last = messages[messages.length - 1];
  const showStatus =
    pending && !(last?.role === "assistant" && last.content && status === "thinking");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.openLabel}
        className="ask-studio surface fixed right-4 bottom-[calc(4rem+env(safe-area-inset-bottom,0px)+0.75rem)] z-40 flex h-12 items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-lg ring-1 ring-black/5 transition-transform hover:-translate-y-0.5 md:right-6 md:bottom-6"
      >
        <MessageCircle className="size-5" />
        <span>{t.open}</span>
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        >
          <SheetHeader className="border-b pr-12">
            <SheetTitle className="text-lg">{t.title}</SheetTitle>
            <SheetDescription>{t.subtitle}</SheetDescription>
          </SheetHeader>

          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-busy={pending}
            className="flex-1 space-y-4 overflow-y-auto px-4 py-5"
          >
            {messages.length === 0 ? (
              <div className="space-y-4">
                <p className="surface rounded-2xl rounded-tl-sm px-4 py-3 leading-relaxed">
                  {t.greeting}
                </p>
                <div className="flex flex-wrap gap-2">
                  {t.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void ask(suggestion)}
                      className="hover:border-highlight hover:text-highlight rounded-full border px-3 py-1.5 text-left text-sm transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) =>
                message.role === "user" ? (
                  <p
                    key={index}
                    className="bg-accent text-foreground ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-2.5 leading-relaxed whitespace-pre-wrap"
                  >
                    {message.content}
                  </p>
                ) : message.content ? (
                  <div
                    key={index}
                    className={cn(
                      "surface max-w-[92%] rounded-2xl rounded-tl-sm px-4 py-3",
                      message.error && "ring-destructive ring-1",
                    )}
                  >
                    <p className="leading-relaxed whitespace-pre-wrap">{message.content}</p>
                    {message.bookingHref && (
                      <Button asChild size="sm" className="mt-3">
                        <Link href={message.bookingHref} onClick={() => setOpen(false)}>
                          <CalendarPlus className="size-3.5" />
                          {t.book}
                        </Link>
                      </Button>
                    )}
                    {message.sources && message.sources.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
                        <span className="text-muted-foreground text-xs">{t.sources}</span>
                        {message.sources.map((source) => (
                          <Link
                            key={source.title}
                            href={source.url}
                            onClick={() => setOpen(false)}
                            className="bg-secondary hover:text-highlight rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                          >
                            {source.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null,
              )
            )}

            {showStatus && status && (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <span className="bg-highlight size-2 animate-pulse rounded-full" aria-hidden />
                {statusText[status]}
              </p>
            )}
          </div>

          <form onSubmit={submit} className="safe-bottom border-t px-4 pt-3">
            <div className="flex items-end gap-2">
              <label htmlFor="ask-studio-input" className="sr-only">
                {t.placeholder}
              </label>
              <textarea
                id="ask-studio-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder={t.placeholder}
                maxLength={CHAT_LIMITS.maxUserChars}
                rows={1}
                className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 field-sizing-content max-h-32 min-h-11 flex-1 resize-none rounded-xl border bg-transparent px-3.5 py-2.5 text-base outline-none focus-visible:ring-3"
              />
              <Button
                type="submit"
                size="icon-lg"
                className="size-11 rounded-full"
                disabled={pending || !input.trim()}
                aria-label={t.send}
              >
                <ArrowUp className="size-5" />
              </Button>
            </div>
            <div className="mt-2 flex items-start justify-between gap-3">
              <p className="text-muted-foreground text-xs leading-snug">
                {t.disclaimer}{" "}
                <a href={businessInfo.phoneHref} className="hover:text-highlight underline">
                  {businessInfo.phone}
                </a>
                .
              </p>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  disabled={pending}
                  className="text-muted-foreground hover:text-highlight flex shrink-0 items-center gap-1 text-xs disabled:opacity-50"
                >
                  <RotateCcw className="size-3" />
                  {t.startOver}
                </button>
              )}
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
