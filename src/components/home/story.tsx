"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { cn } from "cn";
import {
  CALM,
  clamp,
  createFollower,
  createFramePlayer,
  frameUrl,
  HERO_FRAMES,
  loadOrder,
  PHONE,
  savesData,
} from "@/components/home/frame-player";
import track from "@/components/home/story-track.json";

/** The frame each text appears at: closed bottle, cap coming off, brush out, polish into thread. */
const STEP_STARTS = [0, 24, 48, 98];
/** The single picture each text gets for people who prefer reduced motion. */
const STILLS = [0, 40, 83, HERO_FRAMES - 1];
/**
 * The frame each big word appears at. The last one waits until the spool is wound and in place, so
 * for a while there is none.
 */
const WORD_STARTS = [0, 24, 48, 140];
const NO_WORD_FROM = 92;
/** A frame where the object rests in each word. The letters are sized for that moment. */
const WORD_RESTS = [0, 34, 80, HERO_FRAMES - 1];

/** The movement ends a little before the scroll does, so the finished spool can rest. */
const LEAD_IN = 0.02;
const MOVING = 0.9;

const LAST = HERO_FRAMES - 1;
const frameAt = (progress: number) => Math.round(clamp((progress - LEAD_IN) / MOVING) * LAST);
const stepAt = (frame: number) => STEP_STARTS.findLastIndex((start) => frame >= start);
/** The word that shows at a frame. Halfway between two of them, neither does. */
const wordAt = (frame: number) =>
  frame >= NO_WORD_FROM && frame < WORD_STARTS[3]
    ? 2.5
    : WORD_STARTS.findLastIndex((start) => frame >= start);

/**
 * Where the cap and the spool stand in each picture, written by the renderer: x and y of the foot,
 * and the height, as shares of the picture. They are letters in the big words, so the rest of the
 * word follows them.
 */
const standing = (index: number) => (index < 3 ? track.cap : track.spool);
/** `--cap-x`, `--cap-y`, `--cap-h` and the same for the spool, for one frame. */
function places(frame: number): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const name of ["cap", "spool"] as const) {
    // The cap swings away after its last word: the letters stay where it left them.
    const at = track[name][name === "cap" ? Math.min(frame, NO_WORD_FROM - 4) : frame];
    ["x", "y", "h"].forEach((axis, i) => (vars[`--${name}-${axis}`] = String(at[i])));
  }
  return vars;
}

export interface StoryStep {
  /** One short word, very large, with a space where the cap or the spool stands in for a letter. */
  word: string;
  title: string;
  body: string;
  links: { href: string; label: string; button?: boolean }[];
}

/**
 * The top of the home page: a bottle of nail polish that opens and turns into a spool of thread as
 * you scroll. The movement is a series of pre-rendered pictures (design-options/render/bottle.py),
 * and scrolling only chooses which one is on the canvas.
 *
 * All four texts are always in the page, for screen readers and search engines. Tabbing to a link
 * in one that isn't showing scrolls to it.
 */
export function Story({
  steps,
  label,
  skip,
  skipTo,
}: {
  steps: StoryStep[];
  label: string;
  skip: string;
  skipTo: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [shownWord, setShownWord] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const canvas = canvasRef.current;
    if (!section || !pin || !canvas) return;

    const calm = window.matchMedia(CALM).matches;
    const phone = window.matchMedia(PHONE).matches;
    canvas.width = phone ? 560 : 960;
    canvas.height = phone ? 700 : 1200;

    const player = createFramePlayer(canvas, phone ? "hero-small" : "hero");
    const progress = () => {
      const range = Math.max(1, section.offsetHeight - pin.offsetHeight);
      return clamp(-section.getBoundingClientRect().top / range);
    };
    const follower = createFollower(
      progress,
      (value) => {
        const still = Math.min(steps.length - 1, Math.floor(value * steps.length));
        const frame = calm ? STILLS[still] : frameAt(value);
        const now = calm ? still : stepAt(frame);
        setStep(now);
        setShownWord(calm ? still : wordAt(frame));
        for (const [name, place] of Object.entries(places(frame))) {
          pin.style.setProperty(name, place);
        }
        // Until the first picture is on the canvas, the plain image underneath stands in for it.
        if (player.show(frame)) pin.dataset.ready = "";
        // Keeps the "add to home screen" box from covering the texts and the booking button.
        document.documentElement.toggleAttribute(
          "data-over-story",
          section.getBoundingClientRect().bottom > pin.offsetHeight * 0.5,
        );
      },
      calm,
    );

    follower.wake();
    void player.load(calm ? STILLS : loadOrder(HERO_FRAMES, savesData() ? 4 : 1), follower.wake);
    window.addEventListener("scroll", follower.wake, { passive: true });
    window.addEventListener("resize", follower.wake);

    // With a mouse, the whole picture shifts a little, which gives depth.
    function lean(event: PointerEvent) {
      if (calm || event.pointerType !== "mouse") return;
      pin!.style.setProperty("--lean-x", (event.clientX / window.innerWidth - 0.5).toFixed(3));
      pin!.style.setProperty("--lean-y", (event.clientY / window.innerHeight - 0.5).toFixed(3));
    }
    pin.addEventListener("pointermove", lean);
    return () => {
      player.stop();
      follower.stop();
      document.documentElement.removeAttribute("data-over-story");
      window.removeEventListener("scroll", follower.wake);
      window.removeEventListener("resize", follower.wake);
      pin.removeEventListener("pointermove", lean);
    };
  }, [steps.length]);

  function scrollToStep(index: number) {
    const section = sectionRef.current;
    const pin = pinRef.current;
    if (!section || !pin || index === step) return;
    const calm = window.matchMedia(CALM).matches;
    const progress = calm
      ? (index + 0.5) / steps.length
      : LEAD_IN + ((STEP_STARTS[index] + 8) / LAST) * MOVING;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + progress * (section.offsetHeight - pin.offsetHeight) });
  }

  return (
    <section ref={sectionRef} className="story">
      <a href={skipTo} className="story-skip">
        {skip}
      </a>
      <div ref={pinRef} className="story-pin" style={places(0) as CSSProperties}>
        <div className="story-words" aria-hidden>
          {steps.map(({ word }, i) => {
            const halves = word.split(" ");
            const style = {
              "--rest": standing(i)[WORD_RESTS[i]][2],
              // Roughly how wide the longer half is, in type sizes, so it always fits the screen.
              "--half": 0.5 + 0.35 * Math.max(...halves.map((half) => half.length)),
            } as CSSProperties;
            return (
              <div
                key={word}
                className={cn(
                  "story-word",
                  i === 3 && "is-spool",
                  i === shownWord && "is-on",
                  i < shownWord && "is-past",
                )}
                style={style}
              >
                {halves.map((half, side) => (
                  <div key={side}>
                    {[...half].map((letter, n) => (
                      <span key={n} style={{ "--n": side * halves[0].length + n } as CSSProperties}>
                        {letter}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <div className="story-object" role="img" aria-label={label}>
          <picture>
            <source media={PHONE} srcSet={frameUrl("hero-small", 0)} />
            <img src={frameUrl("hero", 0)} alt="" width={960} height={1200} fetchPriority="high" />
          </picture>
          <canvas ref={canvasRef} width={960} height={1200} />
        </div>

        {steps.map(({ title, body, links }, i) => {
          const Title = i === 0 ? "h1" : "h2";
          return (
            <div
              key={title}
              className={cn("story-step", i === step && "is-on")}
              onFocus={() => scrollToStep(i)}
            >
              <Title>{title}</Title>
              <p>{body}</p>
              {links.length > 0 && (
                <div className="story-links">
                  {links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={link.button ? "home-button" : "home-more"}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
