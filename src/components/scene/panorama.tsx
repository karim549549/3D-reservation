"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Mood } from "@/lib/availability";
import { PANORAMA, PANORAMA_TURN, venueFile, type Look } from "@/lib/venue";

/** Part of a sphere around the viewer, textured with a Blender panorama facing the river (+x). */
export function PanoramaPatch({ src, center, radius, yaw, down, up }: {
  src: string;
  center: [number, number, number];
  radius: number;
  yaw: number;
  down: number;
  up: number;
}) {
  const texture = useTexture(src, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
  });
  const geometry = useMemo(() => {
    const rad = THREE.MathUtils.degToRad;
    const g = new THREE.SphereGeometry(radius, 96, 48, Math.PI - rad(yaw), rad(2 * yaw), rad(90 - up), rad(up + down));
    // Three.js spheres are mapped to be seen from outside, so mirror them for a viewer inside.
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    return g;
  }, [radius, yaw, down, up]);

  return (
    <mesh geometry={geometry} position={center} renderOrder={-1} frustumCulled={false}>
      <meshBasicMaterial map={texture} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

const facing = new THREE.Vector3();
/** Extra brightness when looking straight into the room; daylight needs the most. */
const INWARD_GAIN: Record<Mood, number> = { morning: 2.4, day: 2.4, dusk: 1.1, night: 0.9 };

/** Phones get the half-size 360 images; each one is 7680 pixels wide otherwise. */
const phone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 860px)").matches;

/**
 * The path-traced view from one chair. Fades in once its image has loaded.
 * `turn` views go all the way around; the older ones only cover the river side.
 */
export function SeatView({ look, mood, turn, onShown }: { look: Look; mood: Mood; turn: boolean; onShown?: (turn: boolean) => void }) {
  // Eyes adapt to the shade: covered seats are brightened while the sun is up.
  const shaded = !look.key.startsWith("T") && (mood === "morning" || mood === "day");
  const group = useRef<THREE.Group>(null);
  useEffect(() => {
    onShown?.(turn);
  }, [turn, onShown]);
  useFrame(({ camera }, delta) => {
    const mesh = group.current?.children[0];
    if (!(mesh instanceof THREE.Mesh)) return;
    mesh.renderOrder = 10;
    mesh.material.depthTest = false;
    mesh.material.transparent = true;
    mesh.material.opacity = Math.min(1, (group.current?.userData.shown ?? 0) + delta * 2.5);
    if (group.current) group.current.userData.shown = mesh.material.opacity;
    // They adapt again when the guest turns from the bright river to the dim room behind.
    const inward = THREE.MathUtils.smoothstep(-camera.getWorldDirection(facing).x, 0.1, 0.85);
    mesh.material.color.setScalar((shaded ? 1.6 : 1) * (1 + INWARD_GAIN[mood] * inward));
  });
  return (
    <group ref={group}>
      <PanoramaPatch
        src={turn ? seatTurnImage(look.key, mood) : seatImage(look.key, mood)}
        center={look.position} radius={20} {...(turn ? PANORAMA_TURN : PANORAMA)}
      />
    </group>
  );
}

export const seatImage = (key: string, mood: Mood) => venueFile(`${key}-${mood}.webp`);
export const seatTurnImage = (key: string, mood: Mood) => venueFile(`${key}-${mood}-360${phone() ? "-small" : ""}.webp`);

/** Warms the browser cache (files are immutable) without touching the graphics card. Safe if the file is missing. */
export function prefetchImage(src: string) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  image.decode().catch(() => {});
}
