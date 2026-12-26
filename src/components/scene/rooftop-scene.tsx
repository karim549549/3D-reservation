"use client";

import { Canvas } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Mood, TableStatus } from "@/lib/availability";
import { TABLES, seatLook } from "@/lib/venue";
import { CameraRig } from "./camera-rig";
import { City } from "./city";
import { MOODS } from "./moods";
import { PinTracker, TablePins } from "./table-pins";
import { VenueModel } from "./venue-model";

type Props = {
  mood: Mood;
  statuses: Record<string, TableStatus>;
  tableId: string | null;
  seatIndex: number;
  onSelect: (tableId: string) => void;
};

export function RooftopScene({ mood, statuses, tableId, seatIndex, onSelect }: Props) {
  const settings = MOODS[mood];
  const pins = useRef<HTMLDivElement>(null);
  const [arrived, setArrived] = useState(false);
  const table = TABLES.find((t) => t.id === tableId) ?? null;
  const look = useMemo(() => (table ? seatLook(table, seatIndex) : null), [table, seatIndex]);

  return (
    <>
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 55, near: 0.1, far: 1600, position: [-5, 9, 19] }}>
        <City mood={settings} />
        <ambientLight intensity={settings.ambient} />
        <directionalLight
          castShadow color={settings.sunColor} intensity={settings.sun} position={settings.sunPosition}
          shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.03}
          shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-camera-far={70}
        />
        <VenueModel mood={settings} seated={table !== null && arrived} />
        <CameraRig look={look} onArrive={setArrived} />
        {!table && <PinTracker container={pins} />}
        {!table && TABLES.map((t) => (
          <mesh
            key={t.id} position={[t.x, 0.6, t.z]} visible={false}
            onClick={(e) => {
              // A drag that ends on a table is a camera move, not a choice.
              if (e.delta < 5 && statuses[t.id] === "free") onSelect(t.id);
            }}
          >
            <boxGeometry args={[t.width + 1.4, 1.2, t.depth + 0.4]} />
          </mesh>
        ))}
      </Canvas>
      {!table && <TablePins container={pins} statuses={statuses} onSelect={onSelect} />}
    </>
  );
}
