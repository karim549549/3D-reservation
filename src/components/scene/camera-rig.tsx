"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ComponentRef } from "react";
import * as THREE from "three";
import type { Look } from "@/lib/venue";

const OVERVIEW_POSITION = new THREE.Vector3(-5, 9, 19);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.6, -1.5);
const FLIGHT_SECONDS = 2.2;
const MAX_TURN = 1.9;

type Flight = {
  progress: number;
  from: THREE.Vector3;
  via: THREE.Vector3;
  to: THREE.Vector3;
  fromRotation: THREE.Quaternion;
  toRotation: THREE.Quaternion;
};

const lookRotation = (yaw: number, pitch: number) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ"));

/** Orbits the room in the overview; from a seat, dragging turns the guest's head. */
export function CameraRig({ look, onArrive }: { look: Look | null; onArrive: (seated: boolean) => void }) {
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
      : OVERVIEW_POSITION.clone().sub(OVERVIEW_TARGET).multiplyScalar(Math.max(1, 1.45 / aspect)).add(OVERVIEW_TARGET);
    const toRotation = look
      ? lookRotation(look.yaw, look.pitch)
      : new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(to, OVERVIEW_TARGET, camera.up));

    const from = camera.position.clone();
    const via = from.clone().lerp(to, 0.5);
    if (look && from.distanceTo(to) > 6) via.set(to.x, 4.5, to.z + 5);
    else via.y += 0.4;

    const skip = !started.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    started.current = true;
    if (look) head.current = { yaw: look.yaw, pitch: look.pitch };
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
      head.current = {
        yaw: THREE.MathUtils.clamp(yaw + (e.clientX - last.x) * 0.004, look.yaw - MAX_TURN, look.yaw + MAX_TURN),
        pitch: THREE.MathUtils.clamp(pitch + (e.clientY - last.y) * 0.003, -0.7, 0.55),
      };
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
  }, [look, canvas]);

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
        onArrive(look !== null);
      }
    } else if (look) {
      const target = lookRotation(head.current.yaw, head.current.pitch);
      state.camera.quaternion.slerp(target, 1 - Math.exp(-delta * 14));
    }
  });

  return (
    <OrbitControls
      ref={controls} enablePan={false} minDistance={9} maxDistance={48}
      minPolarAngle={0.25} maxPolarAngle={1.3} minAzimuthAngle={-1.1} maxAzimuthAngle={1.1}
    />
  );
}
