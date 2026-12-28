"use client";

import { useEffect, useRef } from "react";
import {
  CALM,
  clamp,
  createFollower,
  createFramePlayer,
  loadOrder,
  OBJECT_FRAMES,
  PHONE,
  savesData,
} from "@/components/home/frame-player";

/** An object on a service card that turns a little as the card passes up the screen. */
export function TurningObject({ folder }: { folder: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const calm = window.matchMedia(CALM).matches;
    const middle = Math.floor(OBJECT_FRAMES / 2);
    const player = createFramePlayer(canvas, folder);
    const follower = createFollower(
      () => {
        const box = canvas.getBoundingClientRect();
        return clamp((window.innerHeight - box.top) / (window.innerHeight + box.height));
      },
      (value) => player.show(calm ? middle : Math.round(value * (OBJECT_FRAMES - 1))),
      calm,
    );

    // Nothing is fetched until the card is nearly on screen.
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        const every = savesData() ? 8 : window.matchMedia(PHONE).matches ? 2 : 1;
        void player.load(calm ? [middle] : loadOrder(OBJECT_FRAMES, every), follower.wake);
        window.addEventListener("scroll", follower.wake, { passive: true });
      },
      { rootMargin: "900px" },
    );
    nearby.observe(canvas);

    return () => {
      nearby.disconnect();
      player.stop();
      follower.stop();
      window.removeEventListener("scroll", follower.wake);
    };
  }, [folder]);

  return <canvas ref={canvasRef} width={960} height={960} aria-hidden />;
}
