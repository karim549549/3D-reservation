"use client";

import { useTexture } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { Mood, TableStatus } from "@/lib/availability";
import { OVERVIEW_EYE, TABLES } from "@/lib/venue";
import { CameraRig, SEAT_FOV } from "./camera-rig";
import { FallbackBoundary } from "./fallback-boundary";
import { Overview } from "./overview";
import { SeatView, seatImage } from "./panorama";
import { PinTracker, TablePins } from "./table-pins";

type Props = {
  mood: Mood;
  statuses: Record<string, TableStatus>;
  tableId: string | null;
  seatIndex: number;
  onSelect: (tableId: string) => void;
};

export function RooftopScene({ mood, statuses, tableId, seatIndex, onSelect }: Props) {
  const pins = useRef<HTMLDivElement>(null);
  const [arrivedAt, setArrivedAt] = useState<string | null>(null);
  const table = TABLES.find((t) => t.id === tableId) ?? null;
  const look = useMemo(() => table?.looks[seatIndex] ?? null, [table, seatIndex]);

  useEffect(() => {
    // Fetch the view while the camera is still flying there.
    if (look) useTexture.preload(seatImage(look.key, mood));
  }, [look, mood]);

  return (
    <>
      <Canvas flat dpr={[1, 2]} camera={{ fov: SEAT_FOV, near: 0.05, far: 2000, position: OVERVIEW_EYE }}>
        <color attach="background" args={["#1a1418"]} />
        <Suspense fallback={null}>
          <Overview mood={mood} />
        </Suspense>
        {look && arrivedAt === look.key && (
          <FallbackBoundary key={`${look.key}-${mood}`}>
            <Suspense fallback={null}>
              <SeatView look={look} mood={mood} />
            </Suspense>
          </FallbackBoundary>
        )}
        <CameraRig look={look} onArrive={setArrivedAt} />
        {!table && <PinTracker container={pins} />}
        {!table && TABLES.map((t) => (
          <mesh
            key={t.id} position={[t.x, 0.6, -t.y]} visible={false}
            onClick={(e) => {
              // A drag that ends on a table is a camera move, not a choice.
              if (e.delta < 5 && statuses[t.id] === "free") onSelect(t.id);
            }}
          >
            <boxGeometry args={[t.size[0], 1.2, t.size[1]]} />
          </mesh>
        ))}
      </Canvas>
      {!table && <TablePins container={pins} statuses={statuses} onSelect={onSelect} />}
    </>
  );
}
