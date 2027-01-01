import { useTexture } from "@react-three/drei";
import { useEffect } from "react";
import type * as THREE from "three";

/**
 * Graphics memory that recently seen views may occupy, so that going back to one is instant. Enough for two times
 * of day and a couple of seats; phones and low-memory devices get half, with their half-size images.
 */
const SMALL_DEVICE = window.matchMedia("(max-width: 860px)").matches || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
const BUDGET = (SMALL_DEVICE ? 256 : 512) * 1024 * 1024;

type Entry = { texture: THREE.Texture; bytes: number; users: number };
/** Oldest first: a view moves to the end whenever it leaves the screen. */
const kept = new Map<string, Entry>();

function free(src: string, entry: Entry) {
  entry.texture.dispose();
  useTexture.clear(src);
  kept.delete(src);
}

/** Frees a texture that won't be wanted again, without waiting for the budget to run out. */
export function discard(src: string) {
  const entry = kept.get(src);
  if (!entry) useTexture.clear(src);
  else if (!entry.users) free(src, entry);
}

/** Frees the views unseen the longest until the rest fit. Anything on screen stays. */
function trim() {
  let total = 0;
  for (const entry of kept.values()) total += entry.bytes;
  for (const [src, entry] of kept) {
    if (total <= BUDGET) return;
    if (entry.users) continue;
    free(src, entry);
    total -= entry.bytes;
  }
}

/** Call for every texture on screen. It stays ready after leaving the screen for as long as memory allows. */
export function useRelease(src: string, texture: THREE.Texture) {
  useEffect(() => {
    const image = texture.image as { width: number; height: number };
    // Four bytes a pixel, plus a third for the smaller copies the graphics card makes.
    const entry = kept.get(src) ?? { texture, bytes: (image.width * image.height * 16) / 3, users: 0 };
    entry.texture = texture;
    entry.users++;
    kept.set(src, entry);
    // Waits a tick, until whatever this replaces has left the screen.
    setTimeout(trim);
    return () => {
      entry.users--;
      kept.delete(src);
      kept.set(src, entry);
      setTimeout(trim);
    };
  }, [src, texture]);
}
