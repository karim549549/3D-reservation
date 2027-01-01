"use client";

import { Canvas, invalidate } from "@react-three/fiber";
import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Mood, TableStatus } from "@/lib/availability";
import { OVERVIEW_EYE, TABLES, type Look } from "@/lib/venue";
import { CameraRig, SEAT_FOV, zoomHead, type Head } from "./camera-rig";
import { FallbackBoundary } from "./fallback-boundary";
import { Overview, forgetOverview, preloadOverview } from "./overview";
import { SeatView } from "./panorama";
import { PinTracker, TablePins } from "./table-pins";
import { BEST, posterFile } from "./textures";

type Props = {
  mood: Mood;
  statuses: Record<string, TableStatus>;
  tableId: string | null;
  seatIndex: number;
  onSelect: (tableId: string) => void;
};

export function RooftopScene({ mood, statuses, tableId, seatIndex, onSelect }: Props) {
  const pins = useRef<HTMLDivElement>(null);
  const head = useRef<Head>({ yaw: 0, pitch: 0, fov: SEAT_FOV });
  const [arrivedAt, setArrivedAt] = useState<string | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [shownView, setShownView] = useState<string | null>(null);
  const [failedView, setFailedView] = useState<string | null>(null);
  const [looked, setLooked] = useState(false);
  const table = TABLES.find((t) => t.id === tableId) ?? null;
  const chosen = useMemo(() => table?.looks[seatIndex] ?? null, [table, seatIndex]);
  // While a new time of day is still being prepared, the old one stays on screen instead of going blank.
  const sceneMood = useDeferredValue(mood);
  const [modelMood, setModelMood] = useState<Mood | null>(null);
  const [failedMood, setFailedMood] = useState<string | null>(null);
  const [satAt, setSatAt] = useState<Look | null>(null);
  // The model isn't relit while a seat photo hides it. Leaving that seat, the photo stays up until the model
  // has caught up, so the flight never crosses the wrong time of day.
  const behind = modelMood !== null && modelMood !== sceneMood && failedMood !== sceneMood && !modelFailed;
  const look = behind && satAt ? satAt : chosen;
  const leaving = look !== chosen;
  const view = look && `${look.key} ${sceneMood}`;
  const seatShowing = !!look && arrivedAt === look.key && !!shownView?.startsWith(`${look.key} `);
  const seated = seatShowing && !leaving;
  if (seated && satAt !== look) setSatAt(look);
  if (!seated && !behind && satAt) setSatAt(null);

  useEffect(() => {
    preloadOverview(mood);
    // Only for the first view; Overview fetches what comes after.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Two frames on, the model has been drawn and the still behind it can go.
  const onModel = useCallback(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setModelReady(true)));
  }, []);
  const onLook = useCallback(() => setLooked(true), []);

  function retry() {
    forgetOverview();
    setModelFailed(false);
    setAttempt((n) => n + 1);
  }

  function zoom(factor: number) {
    zoomHead(head.current, factor);
    onLook();
    invalidate();
  }

  let status = "";
  if (!modelFailed && (!modelReady || leaving)) status = "Loading the 3D view…";
  else if (view && failedView === view) status = "This seat’s photo couldn’t load, so you’re seeing the 3D model.";
  else if (view && shownView !== view) status = "Loading the view from this seat…";

  return (
    <>
      {/* A still of the rooftop from the same camera, until the 3D model arrives over it. */}
      {!modelReady && !table && (
        // eslint-disable-next-line @next/next/no-img-element -- it must match the canvas, pixel for pixel
        <img className="stage-poster" src={posterFile(mood, BEST)} alt="" fetchPriority="high" />
      )}
      <Canvas flat frameloop="demand" dpr={[1, 2]} camera={{ fov: SEAT_FOV, near: 0.05, far: 2000, position: OVERVIEW_EYE }}>
        <FallbackBoundary key={attempt} onError={() => setModelFailed(true)}>
          <Suspense fallback={null}>
            <Overview
              mood={sceneMood} covered={seatShowing} paused={seated}
              onShown={onModel} onMood={setModelMood} onMoodFailed={setFailedMood}
            />
          </Suspense>
        </FallbackBoundary>
        {look && arrivedAt === look.key && (
          <FallbackBoundary key={look.key} resetKey={sceneMood} onError={() => setFailedView(view)}>
            <Suspense fallback={null}>
              <SeatView look={look} mood={sceneMood} onShown={setShownView} onError={setFailedView} />
            </Suspense>
          </FallbackBoundary>
        )}
        <CameraRig look={look} head={head} onArrive={setArrivedAt} onLook={onLook} />
        {!table && !look && <PinTracker container={pins} />}
        {!table && !look && TABLES.map((t) => (
          <mesh
            key={t.id} position={[t.x, 0.6, -t.y]} visible={false}
            onClick={(e) => {
              // A drag that ends on a table is a camera move, not a choice.
              if (e.delta < 5) onSelect(t.id);
            }}
          >
            <boxGeometry args={[t.size[0], 1.2, t.size[1]]} />
          </mesh>
        ))}
      </Canvas>
      {!table && !look && !modelFailed && <TablePins container={pins} statuses={statuses} onSelect={onSelect} />}
      <p className="stage-status" role="status">{status}</p>
      {modelFailed && !table && (
        <div className="stage-failed" role="alert">
          <p>The 3D view couldn’t load. You can still choose a table on the floor map.</p>
          <button type="button" className="ghost" onClick={retry}>Try again</button>
        </div>
      )}
      {table && (
        <>
          <div className="zoom" role="group" aria-label="Zoom">
            <button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)}>+</button>
            <button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)}>−</button>
          </div>
          {!looked && !status && <p className="stage-hint seated">Drag to look around. Scroll or pinch to zoom.</p>}
        </>
      )}
    </>
  );
}
