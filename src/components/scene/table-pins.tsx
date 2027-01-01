"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, type RefObject } from "react";
import * as THREE from "three";
import type { TableStatus } from "@/lib/availability";
import { TABLES } from "@/lib/venue";

const point = new THREE.Vector3();

/** Runs inside the canvas and keeps the HTML pins above their tables. */
export function PinTracker({ container }: { container: RefObject<HTMLDivElement | null> }) {
  const invalidate = useThree((state) => state.invalidate);
  // The pins need one frame to find their places.
  useEffect(() => invalidate(), [invalidate]);
  useFrame(({ camera, size }) => {
    const pins = container.current?.children;
    if (!pins) return;
    TABLES.forEach((table, i) => {
      const pin = pins[i];
      if (!(pin instanceof HTMLElement)) return;
      point.set(table.x, 1.45, -table.y).project(camera);
      const x = (point.x * 0.5 + 0.5) * size.width;
      const y = (-point.y * 0.5 + 0.5) * size.height;
      pin.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      pin.style.zIndex = String(Math.round((1 - point.z) * 10000));
    });
  });
  return null;
}

export function TablePins({ container, statuses, onSelect }: {
  container: RefObject<HTMLDivElement | null>;
  statuses: Record<string, TableStatus>;
  onSelect: (tableId: string) => void;
}) {
  return (
    <div ref={container} className="pins">
      {TABLES.map((t) => (
        <button
          key={t.id} type="button" className="pin" data-status={statuses[t.id]}
          // The floor map is the keyboard route to the same tables.
          tabIndex={-1} onClick={() => onSelect(t.id)} aria-label={`Table ${t.id}, seats ${t.capacity}, ${statuses[t.id]}`}
        >
          {t.id}
        </button>
      ))}
    </div>
  );
}
