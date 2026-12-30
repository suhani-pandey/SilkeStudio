"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bookmark, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  HAIR_PHOTOS,
  INSPIRATION_PHOTOS,
  INSPIRATION_STYLES,
  shapeLabel,
  styleLabel,
  type InspirationPhoto,
} from "@/lib/design-inspiration";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

const SAVED_KEY = "silke_saved_inspiration";
const EMPTY = "[]";

// Saved looks are a per-phone convenience, so they live in localStorage. Read through
// useSyncExternalStore so the server renders "nothing saved" and the browser its real list,
// without a hydration mismatch.
const listeners = new Set<() => void>();
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}
function readSaved(): string {
  try {
    return localStorage.getItem(SAVED_KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}
function writeSaved(ids: string[]) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
  } catch {
    // Private mode: saving simply won't persist.
  }
  listeners.forEach((listener) => listener());
}

type Labels = Dictionary["inspiration"];

export function InspirationGallery({
  kind,
  wall = false,
  t,
  locale,
}: {
  kind: "nails" | "hair";
  /** Only the photos, edge to edge, filling the space given: for the home page. */
  wall?: boolean;
  t: Labels;
  locale: Locale;
}) {
  const photos = kind === "hair" ? HAIR_PHOTOS : INSPIRATION_PHOTOS;
  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState<InspirationPhoto | null>(null);

  const raw = useSyncExternalStore(subscribe, readSaved, () => EMPTY);
  const saved = useMemo<string[]>(() => {
    try {
      return JSON.parse(raw) as string[];
    } catch {
      return [];
    }
  }, [raw]);

  // Only offer styles that actually have photos.
  const styles = INSPIRATION_STYLES.filter((style) => photos.some((p) => p.style === style.id));
  const savedHere = photos.filter((p) => saved.includes(p.id));
  const shown =
    filter === "all"
      ? photos
      : filter === "saved"
        ? savedHere
        : photos.filter((p) => p.style === filter);

  const meta = (p: InspirationPhoto) =>
    [styleLabel(p.style, locale), p.shape && shapeLabel(p.shape, locale)]
      .filter(Boolean)
      .join(" · ");
  const bookHref = (p: InspirationPhoto) =>
    `/book?line=beauty&category=${kind === "hair" ? "Hair" : "Nails"}&design=${encodeURIComponent(`${p.title[locale]} (${meta(p)})`)}`;

  function toggleSave(p: InspirationPhoto) {
    const isSaved = saved.includes(p.id);
    writeSaved(isSaved ? saved.filter((id) => id !== p.id) : [...saved, p.id]);
    toast.success(isSaved ? t.removed : t.savedToast);
  }

  async function share(p: InspirationPhoto) {
    const url = `${window.location.origin}/designs#${p.id}`;
    const title = p.title[locale];
    try {
      if (navigator.share) {
        await navigator.share({ title, text: `${title} — Silke Studio`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(t.copied);
    } catch {
      // The visitor closed the share sheet; nothing to do.
    }
  }

  const chips = [
    { value: "all", label: t.all },
    ...styles.map((s) => ({ value: s.id, label: s.label[locale] })),
    ...(savedHere.length ? [{ value: "saved", label: `${t.saved} (${savedHere.length})` }] : []),
  ];

  return (
    <div>
      {!wall && (
        <div className="word-strip">
          {chips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              aria-pressed={filter === chip.value}
              onClick={() => setFilter(chip.value)}
              className={cn("word", filter === chip.value && "word-on")}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="text-muted-foreground py-20 text-center">{t.noneSaved}</p>
      ) : (
        <ul
          className={
            wall
              ? "home-wall"
              : "look-grid mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-3 xl:grid-cols-4"
          }
        >
          {shown.map((p) => {
            const isSaved = saved.includes(p.id);
            return (
              <li key={p.id} id={p.id} className="scroll-mt-28">
                <div className={cn(wall && "grid min-h-0")}>
                  <div className={cn("group relative", wall && "min-h-0")}>
                    <button
                      type="button"
                      onClick={() => setOpen(p)}
                      aria-label={`${t.view}: ${p.title[locale]}`}
                      className={cn(
                        "bg-muted focus-visible:ring-ring relative block w-full overflow-hidden rounded-3xl outline-none focus-visible:ring-3",
                        wall ? "h-full" : "aspect-[4/5] focus-visible:ring-offset-2",
                      )}
                    >
                      <Image
                        src={p.src}
                        alt={p.alt[locale]}
                        fill
                        sizes="(max-width: 767px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 290px"
                        className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]"
                        style={{ objectPosition: p.focus ?? "50% 50%" }}
                      />
                      <span
                        aria-hidden
                        className="from-ink/55 absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                      />
                    </button>

                    {!wall && (
                      <div className="look-actions absolute top-2.5 right-2.5 flex gap-1 rounded-full bg-black/35 p-1 backdrop-blur-md">
                        <button
                          type="button"
                          onClick={() => share(p)}
                          aria-label={`${t.share}: ${p.title[locale]}`}
                          className="flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20"
                        >
                          <Share2 className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSave(p)}
                          aria-pressed={isSaved}
                          aria-label={`${isSaved ? t.unsave : t.save}: ${p.title[locale]}`}
                          className="flex size-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20"
                        >
                          <Bookmark
                            className={cn(
                              "size-4 transition-transform duration-300",
                              isSaved && "scale-110 fill-white",
                            )}
                          />
                        </button>
                      </div>
                    )}
                  </div>

                  {!wall && (
                    <div className="look-words mt-3 px-0.5">
                      <h3 className="text-xl sm:text-2xl">{p.title[locale]}</h3>
                      <p className="text-muted-foreground mt-1">{meta(p)}</p>
                      <a
                        href={p.credit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground mt-1 inline-block text-xs transition-colors"
                      >
                        {t.photoBy} {p.credit.name}
                      </a>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!wall && (
        <p className="text-muted-foreground mt-12 text-sm">
          {kind === "hair" ? t.hairCreditNote : t.creditNote}
        </p>
      )}

      {/* Larger view with booking. The shared Dialog traps focus and returns it on close. */}
      <Dialog open={!!open} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent
          showCloseButton={false}
          className="look-view max-h-[calc(100svh-2rem)] gap-0 overflow-x-hidden overflow-y-auto p-0 sm:max-w-3xl md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
        >
          {open && (
            <>
              <div className="look-view-photo bg-muted relative aspect-square md:aspect-auto md:min-h-[32rem]">
                <Image
                  src={open.src}
                  alt={open.alt[locale]}
                  fill
                  sizes="(max-width: 768px) 100vw, 420px"
                  className="object-cover"
                  style={{ objectPosition: open.focus ?? "50% 50%" }}
                />
                <a
                  href={open.credit.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-1 text-[0.68rem] text-white/90 backdrop-blur-sm hover:text-white"
                >
                  {t.photoBy} {open.credit.name} · Unsplash
                </a>
              </div>
              <div className="flex flex-col p-6 sm:p-8">
                <DialogTitle className="font-heading pr-10 text-3xl leading-tight font-normal">
                  {open.title[locale]}
                </DialogTitle>
                <DialogDescription className="text-muted-foreground mt-3 text-base leading-relaxed">
                  {open.alt[locale]}.
                </DialogDescription>
                <dl className="look-facts mt-6 grid grid-cols-2 gap-4 border-y py-4 text-base">
                  <div>
                    <dt className="text-muted-foreground text-sm">{t.style}</dt>
                    <dd className="mt-0.5 font-medium">{styleLabel(open.style, locale)}</dd>
                  </div>
                  {open.shape && (
                    <div>
                      <dt className="text-muted-foreground text-sm">{t.shape}</dt>
                      <dd className="mt-0.5 font-medium">{shapeLabel(open.shape, locale)}</dd>
                    </div>
                  )}
                </dl>
                <p className="text-muted-foreground mt-4 text-sm leading-relaxed">
                  {kind === "hair" ? t.hairRecreate : t.recreate}
                </p>
                <div className="mt-auto flex flex-col gap-2.5 pt-6">
                  <Button asChild className="h-12 text-base">
                    <Link href={bookHref(open)}>
                      {t.book}
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 text-base"
                      aria-pressed={saved.includes(open.id)}
                      onClick={() => toggleSave(open)}
                    >
                      <Bookmark
                        className={cn("size-4", saved.includes(open.id) && "fill-current")}
                      />
                      {saved.includes(open.id) ? t.saved : t.save}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 text-base"
                      onClick={() => share(open)}
                    >
                      <Share2 className="size-4" />
                      {t.share}
                    </Button>
                  </div>
                </div>
              </div>
              <DialogClose
                aria-label={t.close}
                className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
              >
                <X className="size-5" />
              </DialogClose>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
