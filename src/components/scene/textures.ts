import { useThree } from "@react-three/fiber";
import { useEffect, useState, startTransition } from "react";
import type { Mood } from "@/lib/availability";
import { venueFile } from "@/lib/venue";
import { holdFrame, releaseFrame } from "./crossfade";
import { discard } from "./use-release";

export const PHONE = window.matchMedia("(max-width: 860px)").matches;

/** "-small" files are half the width and height: a third of the download and a quarter of the graphics memory. */
export type Size = "-small" | "";
/** The sharpest size this screen uses. Phones stay with the small one. */
export const BEST: Size = PHONE ? "-small" : "";

export const atlasFile = (mood: Mood, size: Size) => venueFile(`atlas-${mood}${size}.webp`);
export const backdropFile = (mood: Mood, size: Size) => venueFile(`backdrop-${mood}${size}.webp`);
export const seatFile = (key: string, mood: Mood, size: Size) => venueFile(`${key}-${mood}-360${size}.webp`);
export const posterFile = (mood: Mood, size: Size) => venueFile(`poster-${mood}${size}.webp`);

/** Files already in the browser's cache, which can be shown sharp straight away. */
const downloaded = new Set<string>();

export async function download(src: string) {
  if (downloaded.has(src)) return;
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  await image.decode();
  downloaded.add(src);
}

/** False when the browser reports a slow connection or data saver; browsers that report nothing count as fast. */
export function goodConnection() {
  const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string; downlink?: number } }).connection;
  return !c || (!c.saveData && !c.effectiveType?.endsWith("2g") && c.effectiveType !== "3g" && (c.downlink ?? 10) >= 1.5);
}

/**
 * Says what to put on screen for `name`: the small files first, then the sharp ones once they have downloaded.
 * What is showing stays until its replacement is ready. If `fades`, a new name dissolves in. While `paused`,
 * nothing new is loaded. Call inside the canvas.
 */
export function useSharpening(name: string, files: (name: string, size: Size) => string[], { fades = true, paused = false } = {}) {
  const ready = (n: string) => files(n, BEST).every((f) => downloaded.has(f));
  const first = () => ({ name, size: ready(name) ? BEST : ("-small" as Size) });
  const [shown, setShown] = useState(first);
  const [failed, setFailed] = useState<string | null>(null);
  const next = paused ? null : shown.name !== name ? first() : shown.size !== BEST ? { name, size: BEST } : null;
  const nextName = next?.name;
  const nextSize = next?.size;
  /** A different view, not just a sharper copy of this one. */
  const changing = fades && next !== null && next.name !== shown.name;
  const get = useThree((state) => state.get);

  useEffect(() => {
    if (fades) releaseFrame(get());
  }, [shown.name, fades, get]);

  // Once the sharp files are on screen, their small stand-ins are only taking up graphics memory.
  useEffect(() => {
    if (shown.size === "-small") return;
    // Waits a tick, until the small ones have left the screen.
    const timer = setTimeout(() => files(shown.name, "-small").forEach(discard));
    return () => clearTimeout(timer);
  }, [shown.name, shown.size, files]);

  useEffect(() => {
    if (nextName === undefined || nextSize === undefined) return;
    let wanted = true;
    Promise.all(files(nextName, nextSize).map(download)).then(
      () => {
        if (!wanted) return;
        if (changing) holdFrame(get());
        startTransition(() => setShown({ name: nextName, size: nextSize }));
      },
      () => {
        // A dropped download leaves what is already on screen.
        if (wanted) setFailed(nextName);
      },
    );
    return () => {
      wanted = false;
    };
  }, [nextName, nextSize, changing, files, get]);

  return { ...shown, failed: failed === name && shown.name !== name ? name : null };
}
