"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Mood } from "@/lib/availability";
import { PANORAMA, type Look } from "@/lib/venue";
import { seatFile, useSharpening, type Size } from "./textures";
import { useRelease } from "./use-release";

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
  useRelease(src, texture);
  const geometry = useMemo(() => {
    const rad = THREE.MathUtils.degToRad;
    const g = new THREE.SphereGeometry(radius, 96, 48, Math.PI - rad(yaw), rad(2 * yaw), rad(90 - up), rad(up + down));
    // Three.js spheres are mapped to be seen from outside, so mirror them for a viewer inside.
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    return g;
  }, [radius, yaw, down, up]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} position={center} renderOrder={-1} frustumCulled={false}>
      <meshBasicMaterial map={texture} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

const facing = new THREE.Vector3();
/** Extra brightness when looking straight into the room; daylight needs the most. */
const INWARD_GAIN: Record<Mood, number> = { morning: 2.4, day: 2.4, dusk: 1.1, night: 0.9 };

const seatFiles = (view: string, size: Size) => {
  const [key, mood] = view.split(" ");
  return [seatFile(key, mood as Mood, size)];
};

/** The path-traced view from one chair. Fades in once its image has loaded. */
export function SeatView({ look, mood: wanted, onShown, onError }: {
  look: Look;
  mood: Mood;
  onShown: (view: string) => void;
  onError: (view: string) => void;
}) {
  const group = useRef<THREE.Group>(null);
  // The small photo appears first and is replaced by the sharp one in place. The same goes for another time
  // of day: the old photo stays until the new one is ready.
  const shown = useSharpening(`${look.key} ${wanted}`, seatFiles);
  const mood = shown.name.split(" ")[1] as Mood;
  // Eyes adapt to the shade: covered seats are brightened while the sun is up.
  const shaded = !look.key.startsWith("T") && (mood === "morning" || mood === "day");
  useEffect(() => {
    onShown(shown.name);
  }, [shown.name, onShown]);
  useEffect(() => {
    if (shown.failed) onError(shown.failed);
  }, [shown.failed, onError]);
  useFrame(({ camera, invalidate }, delta) => {
    const mesh = group.current?.children[0];
    if (!(mesh instanceof THREE.Mesh)) return;
    mesh.renderOrder = 10;
    mesh.material.depthTest = false;
    mesh.material.transparent = true;
    // Frames are only drawn on request, so the first one after a pause reports a long delta.
    mesh.material.opacity = Math.min(1, (group.current?.userData.shown ?? 0) + Math.min(delta, 0.1) * 2.5);
    if (mesh.material.opacity < 1) invalidate();
    if (group.current) group.current.userData.shown = mesh.material.opacity;
    // They adapt again when the guest turns from the bright river to the dim room behind.
    const inward = THREE.MathUtils.smoothstep(-camera.getWorldDirection(facing).x, 0.1, 0.85);
    mesh.material.color.setScalar((shaded ? 1.6 : 1) * (1 + INWARD_GAIN[mood] * inward));
  });
  return (
    <group ref={group}>
      <PanoramaPatch src={seatFiles(shown.name, shown.size)[0]} center={look.position} radius={20} {...PANORAMA} />
    </group>
  );
}
