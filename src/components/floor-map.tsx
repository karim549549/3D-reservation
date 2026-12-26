import type { TableStatus } from "@/lib/availability";
import { BAR, TABLES, VENUE } from "@/lib/venue";

/** Flat plan of the same room, for small screens, keyboards and devices without WebGL. */
export function FloorMap({ statuses, selectedId, onSelect }: {
  statuses: Record<string, TableStatus>;
  selectedId: string | null;
  onSelect: (tableId: string) => void;
}) {
  const { south, north, glass, back } = VENUE;
  // Drawn as guests see it: river at the top, north on the left.
  return (
    <svg className="floor-map" viewBox={`${-north - 0.2} -1.2 ${north - south + 0.4} ${-back + 1.4}`} role="group" aria-label="Floor map">
      <text x={0} y={-0.45} textAnchor="middle" className="map-river">THE NILE</text>
      <rect x={-north} y={0} width={north - south} height={-back} className="map-floor" />
      <line x1={-north} x2={-south} y1={-glass} y2={-glass} className="map-glass" />
      <rect x={-BAR.y - BAR.sizeY / 2} y={-BAR.x - BAR.sizeX / 2} width={BAR.sizeY} height={BAR.sizeX} className="map-bar" />
      <text x={-BAR.y} y={-BAR.x + 0.2} textAnchor="middle" className="map-label">Bar</text>
      {TABLES.map((t) => {
        const status = statuses[t.id];
        const free = status === "free";
        const [height, width] = t.size;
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
            <rect x={-t.y - width / 2} y={-t.x - height / 2} width={width} height={height} rx={0.15} />
            <text x={-t.y} y={-t.x + 0.2} textAnchor="middle">{t.id}</text>
          </g>
        );
      })}
    </svg>
  );
}
