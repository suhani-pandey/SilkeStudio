export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** Matches the breakpoint in home.css. Phones get smaller pictures. */
export const PHONE = "(max-width: 820px)";
export const CALM = "(prefers-reduced-motion: reduce)";

/** How many numbered pictures each folder in `public/images/home-v6` holds. */
export const HERO_FRAMES = 160;
export const OBJECT_FRAMES = 24;

export function frameUrl(folder: string, index: number): string {
  return `/images/home-v6/${folder}/${String(index).padStart(3, "0")}.webp`;
}

/**
 * The order to fetch frames in: every eighth, then the gaps, so scrolling already works while most
 * of them are still on their way. `every` skips frames altogether to save data.
 */
export function loadOrder(count: number, every = 1): number[] {
  const order = new Set<number>();
  for (const step of [8, 4, 2, 1]) {
    for (let i = 0; i < count; i += Math.max(step, every)) order.add(i);
  }
  // The movement always ends on its last picture, whatever was skipped.
  order.add(count - 1);
  return [...order];
}

/** The loaded frame closest to `index`, or undefined while nothing has arrived. */
export function nearestFrame<T>(frames: (T | undefined)[], index: number): T | undefined {
  for (let distance = 0; distance < frames.length + index; distance++) {
    const frame = frames[index - distance] ?? frames[index + distance];
    if (frame) return frame;
  }
  return undefined;
}

/** Whether the visitor's browser asks sites to go easy on data. */
export function savesData(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData === true;
}

/** Shows a rendered movement on a canvas, one picture at a time. */
export function createFramePlayer(canvas: HTMLCanvasElement, folder: string) {
  const context = canvas.getContext("2d");
  const frames: (HTMLImageElement | undefined)[] = [];
  let shown: HTMLImageElement | undefined;
  let stopped = false;

  const loadOne = (index: number) =>
    new Promise<void>((resolve) => {
      const image = new Image();
      image.onload = () => {
        frames[index] = image;
        resolve();
      };
      // A missing picture is not worth stopping for; its neighbour is shown instead.
      image.onerror = () => resolve();
      image.src = frameUrl(folder, index);
    });

  return {
    /** Fetches a few at a time, calling back after each so the picture on screen can sharpen up. */
    async load(order: number[], onProgress: () => void) {
      const queue = [...order];
      const worker = async () => {
        while (!stopped) {
          const index = queue.shift();
          if (index === undefined) return;
          await loadOne(index);
          if (!stopped) onProgress();
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    },
    /** Returns whether there was anything to show. */
    show(index: number): boolean {
      const image = nearestFrame(frames, index);
      if (!image || !context) return false;
      if (image !== shown) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        shown = image;
      }
      return true;
    },
    stop() {
      stopped = true;
    },
  };
}

/**
 * Eases a value towards its goal on animation frames, and rests completely once it gets there.
 * `wake` starts it again after a scroll.
 */
export function createFollower(goal: () => number, draw: (value: number) => void, calm: boolean) {
  let frame = 0;
  let previous = 0;
  let value: number | null = null;

  const tick = (now: number) => {
    const elapsed = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const target = goal();
    if (value === null || calm) value = target;
    value += (target - value) * (1 - Math.exp(-elapsed * 8));
    if (Math.abs(target - value) < 0.0005) value = target;
    draw(value);
    frame = value === target ? 0 : requestAnimationFrame(tick);
  };

  return {
    wake() {
      if (frame) return;
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
