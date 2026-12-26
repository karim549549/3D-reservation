"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import type { Mood } from "@/lib/availability";
import { OVERVIEW_EYE, venueFile } from "@/lib/venue";
import { PanoramaPatch } from "./panorama";

const MODEL = venueFile("rooftop.glb");
const DRACO = "/draco/";
/** Phones get textures at half size, which need a quarter of the graphics memory. */
const SIZE = window.matchMedia("(max-width: 860px)").matches ? "-small" : "";
const MOODS: Mood[] = ["morning", "day", "dusk", "night"];

const atlasFile = (mood: Mood) => venueFile(`atlas-${mood}${SIZE}.webp`);
const backdropFile = (mood: Mood) => venueFile(`backdrop-${mood}${SIZE}.webp`);

/**
 * Downloads every time of day's textures, the one on screen first, so switching never waits.
 * Only the downloads are queued here; each image goes to the graphics card the first time it is shown.
 */
export function preloadMoods(first: Mood) {
  const order = [first, ...MOODS.filter((m) => m !== first)];
  order.forEach((mood, i) => {
    const start = () => {
      useTexture.preload(atlasFile(mood));
      useTexture.preload(backdropFile(mood));
    };
    if (i === 0) start();
    else setTimeout(start, i * 600);
  });
}

/** The modelled rooftop. Its lighting was path-traced in Blender, so no lights are needed here. */
export function Overview({ mood }: { mood: Mood }) {
  const { nodes } = useGLTF(MODEL, DRACO);
  const atlas = useTexture(atlasFile(mood), (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = 8;
  });
  const solid = nodes.solid as THREE.Mesh;
  const foliage = nodes.foliage as THREE.Mesh;
  const panes = nodes.panes as THREE.Mesh;

  const leaves = useMemo(() => {
    const geometry = foliage.geometry.clone();
    geometry.setAttribute("color", geometry.getAttribute(`_${mood}`));
    return geometry;
  }, [foliage, mood]);

  return (
    <>
      <PanoramaPatch src={backdropFile(mood)} center={OVERVIEW_EYE} radius={900} yaw={115} down={75} up={40} />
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
