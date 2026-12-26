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

/** The modelled rooftop. Its lighting was path-traced in Blender, so no lights are needed here. */
export function Overview({ mood }: { mood: Mood }) {
  const { nodes } = useGLTF(MODEL, DRACO);
  const atlas = useTexture(venueFile(`atlas-${mood}${SIZE}.webp`), (t) => {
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
      <PanoramaPatch src={venueFile(`backdrop-${mood}${SIZE}.webp`)} center={OVERVIEW_EYE} radius={900} yaw={115} down={75} up={40} />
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
