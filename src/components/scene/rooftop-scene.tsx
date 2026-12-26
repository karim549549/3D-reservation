"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Mood, TableStatus } from "@/lib/availability";
import { OVERVIEW_EYE, TABLES } from "@/lib/venue";

const MOODS: Mood[] = ["morning", "day", "dusk", "night"];
import { CameraRig, SEAT_FOV } from "./camera-rig";
import { FallbackBoundary } from "./fallback-boundary";
import { Overview, preloadMoods } from "./overview";
import { SeatView, prefetchImage, seatImage, seatTurnImage } from "./panorama";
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
  const [turn, setTurn] = useState(false);
  const table = TABLES.find((t) => t.id === tableId) ?? null;
  const look = useMemo(() => table?.looks[seatIndex] ?? null, [table, seatIndex]);
  // While a new time of day is still being prepared, the old one stays on screen instead of going blank.
  const sceneMood = useDeferredValue(mood);

  useEffect(() => {
    preloadMoods(mood);
    // Only runs once: later moods are already queued.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Fetch the view while the camera is still flying there, then the same chair at the other times of day
    // and the table's other chairs, so nothing starts from scratch when you switch.
    if (!look || !table) return;
    const wanted = [mood, ...MOODS.filter((m) => m !== mood)];
    const files = [
      ...wanted.map((m) => [seatTurnImage(look.key, m), seatImage(look.key, m)]),
      ...table.looks.filter((l) => l.key !== look.key).map((l) => [seatTurnImage(l.key, mood), seatImage(l.key, mood)]),
    ];
    const timers = files.map(([turnFile, plainFile], i) =>
      setTimeout(() => {
        prefetchImage(turnFile);
        // Only needed as a fallback until the 360 views exist.
        prefetchImage(plainFile);
      }, i === 0 ? 0 : 300 + i * 400),
    );
    return () => timers.forEach(clearTimeout);
  }, [look, table, mood]);

  const showSeat = useCallback((full: boolean) => setTurn(full), []);

  return (
    <>
      <Canvas flat dpr={[1, 2]} camera={{ fov: SEAT_FOV, near: 0.05, far: 2000, position: OVERVIEW_EYE }}>
        <color attach="background" args={["#1a1418"]} />
        <Suspense fallback={null}>
          <Overview mood={sceneMood} />
        </Suspense>
        {look && arrivedAt === look.key && (
          <FallbackBoundary
            key={`${look.key}-${sceneMood}`}
            fallback={
              <FallbackBoundary>
                <Suspense fallback={null}>
                  <SeatView look={look} mood={sceneMood} turn={false} onShown={showSeat} />
                </Suspense>
              </FallbackBoundary>
            }
          >
            <Suspense fallback={null}>
              <SeatView look={look} mood={sceneMood} turn onShown={showSeat} />
            </Suspense>
          </FallbackBoundary>
        )}
        <CameraRig look={look} turn={turn && !!look} onArrive={setArrivedAt} />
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
