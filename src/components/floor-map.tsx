import type { TableStatus } from "@/lib/availability";
import { BAR, FLOOR, TABLES } from "@/lib/venue";

/** Flat plan of the same room, for small screens, keyboards and devices without WebGL. */
export function FloorMap({ statuses, selectedId, onSelect }: {
  statuses: Record<string, TableStatus>;
  selectedId: string | null;
  onSelect: (tableId: string) => void;
}) {
  const { minX, maxX, minZ, maxZ, glassZ } = FLOOR;
  return (
    <svg className="floor-map" viewBox={`${minX - 0.3} ${minZ - 1.8} ${maxX - minX + 0.6} ${maxZ - minZ + 2.1}`} role="group" aria-label="Floor map">
      <text x={0} y={minZ - 0.6} textAnchor="middle" className="map-river">THE NILE</text>
      <rect x={minX} y={minZ} width={maxX - minX} height={maxZ - minZ} className="map-floor" />
      <line x1={minX} x2={maxX} y1={glassZ} y2={glassZ} className="map-glass" />
      <rect x={BAR.x - BAR.width / 2} y={BAR.z - BAR.depth / 2} width={BAR.width} height={BAR.depth} className="map-bar" />
      <text x={BAR.x} y={BAR.z + 0.25} textAnchor="middle" className="map-label">Bar</text>
      {TABLES.map((t) => {
        const status = statuses[t.id];
        const free = status === "free";
        const width = Math.max(t.width, 1.5);
        const height = Math.max(t.depth, 1);
        return (
          <g
            key={t.id} role="button" className="map-table" data-status={status} data-selected={t.id === selectedId}
            tabIndex={free ? 0 : -1} aria-disabled={!free} aria-pressed={t.id === selectedId}
            aria-label={`Table ${t.id}, seats ${t.capacity}, ${status}`}
            onClick={() => free && onSelect(t.id)}
            onKeyDown={(e) => {
              if (free && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                onSelect(t.id);
              }
            }}
          >
            <rect x={t.x - width / 2} y={t.z - height / 2} width={width} height={height} rx={0.2} />
            <text x={t.x} y={t.z + 0.24} textAnchor="middle">{t.id}</text>
          </g>
        );
      })}
    </svg>
  );
}
