"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Mood } from "@/lib/availability";
import { PANORAMA, type Look } from "@/lib/venue";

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

/** The path-traced view from one chair. Fades in once its image has loaded. */
export function SeatView({ look, mood }: { look: Look; mood: Mood }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const mesh = group.current?.children[0];
    if (!(mesh instanceof THREE.Mesh)) return;
    mesh.renderOrder = 10;
    mesh.material.depthTest = false;
    mesh.material.transparent = true;
    mesh.material.opacity = Math.min(1, (group.current?.userData.shown ?? 0) + delta * 2.5);
    if (group.current) group.current.userData.shown = mesh.material.opacity;
  });
  return (
    <group ref={group}>
      <PanoramaPatch src={seatImage(look.key, mood)} center={look.position} radius={20} {...PANORAMA} />
    </group>
  );
}

export const seatImage = (key: string, mood: Mood) => `/venue/${key}-${mood}.webp`;
