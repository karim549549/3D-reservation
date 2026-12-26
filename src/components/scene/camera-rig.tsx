"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ComponentRef } from "react";
import * as THREE from "three";
import { OVERVIEW_EYE, PANORAMA, type Look } from "@/lib/venue";

const OVERVIEW_POSITION = new THREE.Vector3(...OVERVIEW_EYE);
const OVERVIEW_TARGET = new THREE.Vector3(-4, 3.2, 0.4);
const FLIGHT_SECONDS = 2.2;
export const SEAT_FOV = 52;
const EAST = -Math.PI / 2;

type Flight = {
  progress: number;
  from: THREE.Vector3;
  via: THREE.Vector3;
  to: THREE.Vector3;
  fromRotation: THREE.Quaternion;
  toRotation: THREE.Quaternion;
};

const rad = THREE.MathUtils.degToRad;

/** Angles in radians. Yaw 0 faces the river. */
const lookRotation = (yaw: number, pitch: number) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, EAST + yaw, 0, "YXZ"));

/** Keeps the whole frame inside the part of the view that was rendered. */
function clampHead(yaw: number, pitch: number, aspect: number, turn: boolean) {
  const halfHeight = rad(SEAT_FOV / 2);
  const halfWidth = Math.atan(Math.tan(halfHeight) * aspect);
  const side = Math.max(0, rad(PANORAMA.yaw) - halfWidth - 0.12);
  return {
    yaw: turn ? yaw : THREE.MathUtils.clamp(yaw, -side, side),
    pitch: THREE.MathUtils.clamp(pitch, -rad(PANORAMA.down) + halfHeight + 0.09, rad(PANORAMA.up) - halfHeight - 0.09),
  };
}

/** Orbits the room in the overview; from a seat, dragging turns the guest's head. */
export function CameraRig({ look, turn, onArrive }: { look: Look | null; turn: boolean; onArrive: (lookKey: string | null) => void }) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const aspect = useThree((state) => state.size.width / state.size.height);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const flight = useRef<Flight | null>(null);
  const head = useRef({ yaw: 0, pitch: 0 });
  const started = useRef(false);

  useEffect(() => {
    const to = look
      ? new THREE.Vector3(...look.position)
      : OVERVIEW_POSITION.clone().sub(OVERVIEW_TARGET).multiplyScalar(Math.min(1.5, Math.max(0.86, 1.1 / aspect))).add(OVERVIEW_TARGET);
    const toRotation = look
      ? lookRotation(rad(look.yaw), rad(look.pitch))
      : new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(to, OVERVIEW_TARGET, camera.up));

    const from = camera.position.clone();
    const via = from.clone().lerp(to, 0.5);
    if (look && from.distanceTo(to) > 6) via.set(to.x - 5, 4.2, to.z);
    else via.y += 0.4;

    const skip = !started.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    started.current = true;
    if (look) head.current = { yaw: rad(look.yaw), pitch: rad(look.pitch) };
    flight.current = { progress: skip ? 1 : 0, from, via, to, fromRotation: camera.quaternion.clone(), toRotation };
  }, [look, camera, aspect]);

  useEffect(() => {
    if (!look) return;
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!last || flight.current) return;
      const { yaw, pitch } = head.current;
      const perPixel = rad(SEAT_FOV) / canvas.clientHeight;
      head.current = clampHead(yaw + (e.clientX - last.x) * perPixel, pitch + (e.clientY - last.y) * perPixel, aspect, turn);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      last = null;
    };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [look, canvas, aspect, turn]);

  useFrame((state, delta) => {
    const f = flight.current;
    const orbit = controls.current;
    if (orbit) orbit.enabled = !f && !look;

    if (f) {
      f.progress = Math.min(1, f.progress + Math.min(delta, 0.2) / FLIGHT_SECONDS);
      const t = THREE.MathUtils.smootherstep(f.progress, 0, 1);
      const a = f.from.clone().lerp(f.via, t);
      const b = f.via.clone().lerp(f.to, t);
      state.camera.position.copy(a.lerp(b, t));
      state.camera.quaternion.slerpQuaternions(f.fromRotation, f.toRotation, t);
      if (f.progress === 1) {
        flight.current = null;
        if (orbit && !look) {
          orbit.target.copy(OVERVIEW_TARGET);
          orbit.update();
        }
        onArrive(look?.key ?? null);
      }
    } else if (look) {
      const target = lookRotation(head.current.yaw, head.current.pitch);
      state.camera.quaternion.slerp(target, 1 - Math.exp(-delta * 14));
    }
  });

  return (
    <OrbitControls
      ref={controls} enablePan={false} minDistance={9} maxDistance={30}
      minPolarAngle={0.5} maxPolarAngle={1.25} minAzimuthAngle={-2.1} maxAzimuthAngle={-0.75}
    />
  );
}
