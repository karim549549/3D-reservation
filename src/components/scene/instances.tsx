"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";

export type Instance = { matrix: THREE.Matrix4; color: string };

type Vec3 = [number, number, number];

/** Collects many small parts so each shape is drawn in a single call. */
export class Parts {
  readonly items: Instance[] = [];
  private origin = new THREE.Matrix4();

  at(x: number, z: number, rotationY = 0, y = 0) {
    this.origin = new THREE.Matrix4().makeRotationY(rotationY).setPosition(x, y, z);
    return this;
  }

  add(position: Vec3, size: Vec3, color: string, rotation: Vec3 = [0, 0, 0]) {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(...size),
    );
    this.items.push({ matrix: this.origin.clone().multiply(local), color });
    return this;
  }
}

export function Instances({ items, children, shadows = false }: {
  items: Instance[];
  children: ReactNode;
  shadows?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const color = new THREE.Color();
    items.forEach((item, i) => {
      mesh.setMatrixAt(i, item.matrix);
      mesh.setColorAt(i, color.set(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);

  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[undefined, undefined, items.length]}
      castShadow={shadows}
      receiveShadow={shadows}
      frustumCulled={false}
    >
      {children}
    </instancedMesh>
  );
}

export function seededRandom(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
