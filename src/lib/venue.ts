import layout from "./rooftop-layout.json";

/**
 * The same layout file drives the Blender model, so the site and the renders cannot drift apart.
 * Layout: x east to the river, y north, metres. Three.js: x east, y up, z south.
 */

export type ZoneId = "terrace" | "garden" | "bar" | "lounge";

/** Angles in degrees. Yaw 0 looks straight at the river, positive turns left (north). */
export type Look = { key: string; position: [number, number, number]; yaw: number; pitch: number };

export type Table = {
  id: string;
  zone: ZoneId;
  x: number;
  y: number;
  /** Plan size including chairs, for hit areas and the floor map. */
  size: [number, number];
  capacity: number;
  view: string;
  looks: Look[];
};

export const ZONES: Record<ZoneId, string> = {
  terrace: "Nile terrace",
  garden: "Green wall",
  bar: "Bar",
  lounge: "Lounge",
};


/** Files are cached for a year, so raise the version whenever the model is rendered again. */
export const venueFile = (name: string) => `/venue/${name}?v=3`;

export const VENUE = layout.venue;
export const BAR = layout.bar;

/** What one rendered chair view covers, matching PANO in modeling/build.py. */
export const PANORAMA = { yaw: 95, down: 52, up: 34 };
/** The newer chair views go all the way around (`render-all.sh turn`). Same height, so the same pixel density. */
export const PANORAMA_TURN = { yaw: 180, down: 52, up: 34 };
/** Camera used for the overview backdrop, matching OVERVIEW_EYE in modeling/build.py. */
export const OVERVIEW_EYE: [number, number, number] = [-24, 10.5, 6.5];

const SIZES: Record<ZoneId, [number, number]> = {
  terrace: [1.5, 2.4],
  garden: [1.5, 2.4],
  bar: [0.9, 1.3],
  lounge: [1.8, 2.9],
};

const VIEWS: Record<string, string> = {
  T1: "At the railing, with the twin towers across the river",
  T2: "At the railing, in the middle of the terrace",
  T3: "At the railing, in the middle of the terrace",
  T4: "At the railing, looking up the river to the south",
  G1: "Under the pergola beside the green wall, one row back from the terrace",
  G2: "The quiet corner by the green wall, with the river beyond the terrace",
  B1: "Facing the river across the bar",
  B2: "Facing the river across the bar",
  L1: "Sofas just inside the terrace, with a wide river view",
  L2: "Sofas at the back of the lounge, with the river in the distance",
};

export const AREAS: Record<ZoneId, string> = {
  terrace: "Four tables along the railing, with nothing between you and the river.",
  garden: "Two tables under the pergola, beside a wall of ivy.",
  bar: "Stools at the counter, facing the river across the bar.",
  lounge: "Low sofas and wide tables for a longer evening.",
};

export const TABLES: Table[] = layout.tables.map((t) => {
  const zone = t.zone as ZoneId;
  const seats = layout.seats[zone];
  return {
    id: t.id,
    zone,
    x: t.x,
    y: t.y,
    size: SIZES[zone],
    capacity: seats.length,
    view: VIEWS[t.id],
    looks: seats.map(([dx, dy], i) => ({
      key: `${t.id}-${i + 1}`,
      position: [t.x + dx, layout.eye[zone], -(t.y + dy)],
      // Guests on either side of a table turn from each other towards the river.
      yaw: zone === "bar" ? 0 : dy > 0 ? -14 : 14,
      pitch: -9,
    })),
  };
});

export const MAX_PARTY = Math.max(...TABLES.map((t) => t.capacity));
