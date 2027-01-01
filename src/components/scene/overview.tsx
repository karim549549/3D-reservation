"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Mood } from "@/lib/availability";
import { BEST, atlasFile, backdropFile, download, goodConnection, useSharpening, type Size } from "./textures";
import { OVERVIEW_EYE, venueFile } from "@/lib/venue";
import { PanoramaPatch } from "./panorama";
import { useRelease } from "./use-release";

const MODEL = venueFile("rooftop.glb");
const DRACO = "/draco/";
const MOODS: Mood[] = ["morning", "day", "dusk", "night"];

const moodFiles = (mood: Mood, size: Size) => [atlasFile(mood, size), backdropFile(mood, size)];
const overviewFiles = (mood: string, size: Size) => moodFiles(mood as Mood, size);

/** Starts the first textures downloading alongside the model, not after it. */
export function preloadOverview(mood: Mood) {
  for (const file of moodFiles(mood, "-small")) useTexture.preload(file);
}

/**
 * Fetches the other times of day, one file at a time, so that switching doesn't wait.
 * Only into the browser's cache, and not at all on a slow or metered connection.
 */
async function fetchOtherMoods(current: Mood, stopped: () => boolean) {
  if (!goodConnection()) return;
  for (const file of MOODS.filter((m) => m !== current).flatMap((m) => moodFiles(m, BEST))) {
    if (stopped()) return;
    await download(file).catch(() => {});
  }
}

type Props = {
  mood: Mood;
  /** A seat photo is all that can be seen. */
  covered: boolean;
  /** Nobody is about to see the model, so a new time of day can wait. */
  paused: boolean;
  onShown: () => void;
  /** Which time of day the model is lit for. */
  onMood: (mood: Mood) => void;
  onMoodFailed: (mood: string) => void;
};

/** The modelled rooftop. Its lighting was path-traced in Blender, so no lights are needed here. */
export function Overview({ mood: wanted, covered, paused, onShown, onMood, onMoodFailed }: Props) {
  const { nodes } = useGLTF(MODEL, DRACO);
  const shown = useSharpening(wanted, overviewFiles, { fades: !covered, paused });
  const mood = shown.name as Mood;
  const sharp = shown.size === BEST;
  const atlas = useTexture(atlasFile(mood, shown.size), (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = 8;
  });
  // Stays on the graphics card for switching back, for as long as the memory budget allows.
  useRelease(atlasFile(mood, shown.size), atlas);
  // Mounts only once the model and its first textures have arrived.
  useEffect(() => {
    onShown();
  }, [onShown]);
  useEffect(() => {
    onMood(mood);
  }, [mood, onMood]);
  useEffect(() => {
    if (shown.failed) onMoodFailed(shown.failed);
  }, [shown.failed, onMoodFailed]);
  useEffect(() => {
    if (!sharp) return;
    let stopped = false;
    void fetchOtherMoods(mood, () => stopped);
    return () => {
      stopped = true;
    };
  }, [mood, sharp]);
  const solid = nodes.solid as THREE.Mesh;
  const foliage = nodes.foliage as THREE.Mesh;
  const panes = nodes.panes as THREE.Mesh;

  const leaves = useMemo(() => {
    const geometry = foliage.geometry.clone();
    geometry.setAttribute("color", geometry.getAttribute(`_${mood}`));
    return geometry;
  }, [foliage, mood]);
  useEffect(() => () => leaves.dispose(), [leaves]);

  return (
    <>
      <PanoramaPatch src={backdropFile(mood, shown.size)} center={OVERVIEW_EYE} radius={900} yaw={115} down={75} up={40} />
      <mesh geometry={solid.geometry} position={solid.position} quaternion={solid.quaternion} scale={solid.scale}>
        <meshBasicMaterial map={atlas} toneMapped={false} />
      </mesh>
      <mesh geometry={leaves} position={foliage.position} quaternion={foliage.quaternion} scale={foliage.scale}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh geometry={panes.geometry} position={panes.position} quaternion={panes.quaternion} scale={panes.scale}>
        <meshBasicMaterial color="#cfe3e6" transparent opacity={mood === "night" ? 0.05 : 0.1} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

useGLTF.preload(MODEL, DRACO);

/** Forgets failed downloads, so that the next attempt fetches them again. */
export function forgetOverview() {
  useGLTF.clear(MODEL);
  for (const mood of MOODS) {
    for (const file of [...moodFiles(mood, "-small"), ...moodFiles(mood, "")]) useTexture.clear(file);
  }
}
