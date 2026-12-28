"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { GalleryImage } from "@/lib/gallery";
import { cn } from "cn";

/** Grid placement for each of the four photos in the wide-screen mosaic. */
const MOSAIC = ["lg:col-span-2 lg:row-span-2", "lg:col-span-1", "lg:col-span-1", "lg:col-span-2"];

interface Labels {
  open: string;
  close: string;
  previous: string;
  next: string;
}

/**
 * The home page gallery. Each photo opens larger in a dialog; with more than one photo, arrow
 * buttons and the keyboard's arrow keys step through them. The shared Dialog traps focus, closes on
 * Escape and hands focus back to the photo that opened it.
 */
export function GalleryGrid({
  images,
  t,
  className,
}: {
  images: GalleryImage[];
  t: Labels;
  /** Replaces the usual sizing, for a gallery that fills the space it is given. */
  className?: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? null : images[index];
  const many = images.length > 1;
  const mosaic = images.length === 4;

  const step = (by: number) =>
    setIndex((i) => (i === null ? i : (i + by + images.length) % images.length));

  return (
    <>
      {/* Four photos make an editorial mosaic on wide screens — one large, two small, one wide —
          and an even two-by-two grid on phones. Any other count falls back to plain squares. */}
      <div
        className={
          className ??
          cn(
            "mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:gap-5",
            mosaic && "lg:h-[36rem] lg:grid-cols-4 lg:grid-rows-2",
          )
        }
      >
        {images.map((image, i) => (
          <div
            key={image.src}
            className={cn(
              !className && "aspect-square",
              mosaic && "lg:aspect-auto",
              mosaic && MOSAIC[i],
            )}
          >
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${t.open}: ${image.alt}`}
              className="group bg-muted focus-visible:ring-ring relative block h-full w-full overflow-hidden rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-offset-2"
            >
              <Image
                src={image.src}
                alt=""
                fill
                sizes="(max-width: 1024px) 110vw, 800px"
                className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
              />
              {/* A soft darkening and a hairline frame slide in on hover. */}
              <span
                aria-hidden
                className="from-ink/45 absolute inset-0 bg-gradient-to-t to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
              <span
                aria-hidden
                className="absolute inset-3 rounded-xl border border-white/0 transition-all duration-500 group-hover:inset-4 group-hover:border-white/60"
              />
            </button>
          </div>
        ))}
      </div>

      <Dialog open={current !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent
          showCloseButton={false}
          className="max-w-[min(56rem,calc(100%-2rem))] gap-0 overflow-hidden bg-black p-0 sm:max-w-[min(56rem,calc(100%-2rem))]"
          onKeyDown={(event) => {
            if (!many) return;
            if (event.key === "ArrowRight") step(1);
            if (event.key === "ArrowLeft") step(-1);
          }}
        >
          {current && (
            <>
              <DialogTitle className="sr-only">{current.alt}</DialogTitle>
              <div className="relative aspect-square max-h-[calc(100dvh-2rem)] w-full sm:aspect-[4/3]">
                <Image
                  key={current.src}
                  src={current.src}
                  alt={current.alt}
                  fill
                  sizes="(max-width: 896px) 100vw, 896px"
                  className="animate-in fade-in-0 object-contain duration-300"
                />
              </div>
              <DialogClose
                aria-label={t.close}
                className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
              >
                <X className="size-5" />
              </DialogClose>
              {many && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={t.previous}
                    className="absolute top-1/2 left-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label={t.next}
                    className="absolute top-1/2 right-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
