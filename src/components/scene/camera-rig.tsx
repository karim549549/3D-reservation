"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ComponentRef, type RefObject } from "react";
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

const MIN_FOV = 28;

/** Where the guest is looking from a chair. Angles in radians, the field of view in degrees. */
export type Head = { yaw: number; pitch: number; fov: number };

export const zoomHead = (head: Head, factor: number) => {
  head.fov = THREE.MathUtils.clamp(head.fov * factor, MIN_FOV, SEAT_FOV);
};

/** Keeps the whole frame inside the part of the view that was rendered. */
function clampPitch(pitch: number, fov: number) {
  const halfHeight = rad(fov / 2);
  return THREE.MathUtils.clamp(pitch, -rad(PANORAMA.down) + halfHeight + 0.09, rad(PANORAMA.up) - halfHeight - 0.09);
}

type Props = {
  look: Look | null;
  head: RefObject<Head>;
  onArrive: (lookKey: string | null) => void;
  /** Called the first time the guest turns or zooms. */
  onLook: () => void;
};

/** Orbits the room in the overview; from a seat, dragging or the arrow keys turn the guest's head. */
export function CameraRig({ look, head, onArrive, onLook }: Props) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const aspect = useThree((state) => state.size.width / state.size.height);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const flight = useRef<Flight | null>(null);
  const started = useRef(false);
  const moving = useRef(false);

  useEffect(() => {
    let to: THREE.Vector3;
    if (look) {
      to = new THREE.Vector3(...look.position);
    } else {
      const offset = new THREE.Spherical().setFromVector3(OVERVIEW_POSITION.clone().sub(OVERVIEW_TARGET));
      offset.radius *= Math.min(1.5, Math.max(0.86, 1.1 / aspect));
      // Narrow screens look down a little more, which spreads the tables apart with the river still in frame.
      if (aspect < 1.4) offset.phi = 1.08;
      to = new THREE.Vector3().setFromSpherical(offset).add(OVERVIEW_TARGET);
    }
    const toRotation = look
      ? lookRotation(rad(look.yaw), rad(look.pitch))
      : new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(to, OVERVIEW_TARGET, camera.up));

    const from = camera.position.clone();
    const via = from.clone().lerp(to, 0.5);
    if (look && from.distanceTo(to) > 6) via.set(to.x - 5, 4.2, to.z);
    else via.y += 0.4;

    const skip = !started.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    started.current = true;
    if (look) Object.assign(head.current, { yaw: rad(look.yaw), pitch: rad(look.pitch), fov: SEAT_FOV });
    flight.current = { progress: skip ? 1 : 0, from, via, to, fromRotation: camera.quaternion.clone(), toRotation };
    invalidate();
  }, [look, camera, aspect, head, invalidate]);

  useEffect(() => {
    if (!look) return;
    const pointers = new Map<number, { x: number; y: number }>();
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const turnBy = (dx: number, dy: number) => {
      head.current.yaw += dx;
      head.current.pitch = clampPitch(head.current.pitch + dy, head.current.fov);
      onLook();
      invalidate();
    };
    const zoomBy = (factor: number) => {
      zoomHead(head.current, factor);
      turnBy(0, 0);
    };
    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.focus({ preventScroll: true });
    };
    const move = (e: PointerEvent) => {
      const last = pointers.get(e.pointerId);
      if (!last || flight.current || pointers.size > 2) return;
      const before = pointers.size === 2 ? spread() : 0;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        zoomBy(before / Math.max(1, spread()));
      } else {
        const perPixel = rad(head.current.fov) / canvas.clientHeight;
        turnBy((e.clientX - last.x) * perPixel, (e.clientY - last.y) * perPixel);
      }
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(Math.exp(e.deltaY * 0.001));
    };
    const keys: Record<string, () => void> = {
      ArrowLeft: () => turnBy(0.12, 0),
      ArrowRight: () => turnBy(-0.12, 0),
      ArrowUp: () => turnBy(0, 0.08),
      ArrowDown: () => turnBy(0, -0.08),
      "+": () => zoomBy(0.85),
      "=": () => zoomBy(0.85),
      "-": () => zoomBy(1 / 0.85),
    };
    const key = (e: KeyboardEvent) => {
      if (!keys[e.key] || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      keys[e.key]();
    };

    canvas.setAttribute("tabindex", "0");
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", "View from your seat. Arrow keys look around, plus and minus zoom.");
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("keydown", key);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      canvas.removeAttribute("tabindex");
      canvas.removeAttribute("role");
      canvas.removeAttribute("aria-label");
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("keydown", key);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [look, canvas, head, onLook, invalidate]);

  // Frames are only drawn on request: each one asks for the next while something is still moving.
  useFrame((state, elapsed) => {
    // The first frame after a pause reports the whole pause; later ones report real time, however slow.
    const delta = Math.min(elapsed, moving.current ? 0.2 : 1 / 30);
    moving.current = false;
    const again = () => {
      moving.current = true;
      state.invalidate();
    };
    const f = flight.current;
    const orbit = controls.current;
    if (orbit) orbit.enabled = !f && !look;

    const lens = state.camera as THREE.PerspectiveCamera;
    const fov = look && !f ? head.current.fov : SEAT_FOV;
    if (Math.abs(lens.fov - fov) > 0.01) {
      lens.fov = THREE.MathUtils.damp(lens.fov, fov, 14, delta);
      lens.updateProjectionMatrix();
      again();
    }

    if (f) {
      f.progress = Math.min(1, f.progress + delta / FLIGHT_SECONDS);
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
      again();
    } else if (look) {
      const target = lookRotation(head.current.yaw, head.current.pitch);
      state.camera.quaternion.slerp(target, 1 - Math.exp(-delta * 14));
      if (state.camera.quaternion.angleTo(target) > 0.0005) again();
    }
  });

  return (
    <OrbitControls
      ref={controls} enablePan={false} minDistance={9} maxDistance={30}
      minPolarAngle={0.5} maxPolarAngle={1.25} minAzimuthAngle={-2.1} maxAzimuthAngle={-0.75}
    />
  );
}
