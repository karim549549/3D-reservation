/**
 * Approximate layout of the Zamalek rooftop, inferred from public photos.
 * Units are metres. The river lies towards -z and the terrace floor is y = 0.
 */

export type ZoneId = "terrace" | "garden" | "bar" | "lounge";

export type Seat = { x: number; z: number; rotation: number };

export type Table = {
  id: string;
  zone: ZoneId;
  x: number;
  z: number;
  width: number;
  depth: number;
  capacity: number;
  view: string;
  seats: Seat[];
};

export const ZONES: Record<ZoneId, string> = {
  terrace: "Nile terrace",
  garden: "Garden wall",
  bar: "Bar",
  lounge: "Lounge",
};

export const FLOOR = { minX: -11, maxX: 11, minZ: -9, maxZ: 8, glassZ: -3 };

export const BAR = { x: 0, z: 1.5, width: 6, depth: 3.6 };

// A seat with rotation 0 faces the river (-z).
const FACE_RIVER = 0;
const FACE_RIGHT = -Math.PI / 2;
const FACE_LEFT = Math.PI / 2;

/** Seats sit on the two sides of the table so nobody has their back to the river. */
function sideSeats(x: number, z: number, reach: number, offsets: number[]): Seat[] {
  return [
    ...offsets.map((o) => ({ x: x - reach, z: z + o, rotation: FACE_RIGHT })),
    ...offsets.map((o) => ({ x: x + reach, z: z + o, rotation: FACE_LEFT })),
  ];
}

function tableForFour(id: string, zone: ZoneId, x: number, z: number, view: string): Table {
  return {
    id, zone, x, z, view,
    width: 1, depth: 1.5, capacity: 4,
    seats: sideSeats(x, z, 0.95, [-0.4, 0.4]),
  };
}

function loungeTable(id: string, x: number, z: number, view: string): Table {
  return {
    id, zone: "lounge", x, z, view,
    width: 1.1, depth: 1.9, capacity: 6,
    seats: sideSeats(x, z, 1.15, [-0.65, 0, 0.65]),
  };
}

function barPair(id: string, seats: Seat[], view: string): Table {
  return {
    id, zone: "bar", view,
    x: (seats[0].x + seats[1].x) / 2,
    z: (seats[0].z + seats[1].z) / 2,
    width: 0.9, depth: 0.9, capacity: 2,
    seats,
  };
}

const RAILING_VIEW = "Right at the railing, open river in front of you";

export const TABLES: Table[] = [
  ...[-9.2, -5.8, -2.4, 1, 4.4].map((x, i) =>
    tableForFour(`T${i + 1}`, "terrace", x, -6.9, RAILING_VIEW),
  ),
  {
    id: "T6", zone: "terrace", x: 8.6, z: -6.2, width: 1.2, depth: 3.5, capacity: 8,
    view: "Long table on the open deck, looking up the river",
    seats: sideSeats(8.6, -6.2, 1.05, [-1.2, -0.4, 0.4, 1.2]),
  },
  ...[-1, 2.2, 5.4].map((z, i) =>
    tableForFour(`G${i + 1}`, "garden", -8.6, z, "Under the pergola beside the green wall, river beyond the glass"),
  ),
  barPair("B1", [{ x: -1.9, z: 3.95, rotation: FACE_RIVER }, { x: -1.1, z: 3.95, rotation: FACE_RIVER }], "Across the bar to the river"),
  barPair("B2", [{ x: 1.1, z: 3.95, rotation: FACE_RIVER }, { x: 1.9, z: 3.95, rotation: FACE_RIVER }], "Across the bar to the river"),
  barPair("B3", [{ x: -3.6, z: 1.1, rotation: FACE_RIGHT }, { x: -3.6, z: 1.9, rotation: FACE_RIGHT }], "Side of the bar, river through the glass"),
  barPair("B4", [{ x: 3.6, z: 1.1, rotation: FACE_LEFT }, { x: 3.6, z: 1.9, rotation: FACE_LEFT }], "Side of the bar, river through the glass"),
  tableForFour("L1", "lounge", 8, -1, "Just inside the glass, river past the terrace"),
  loungeTable("L2", 8, 2.4, "Sofas, with the river in the distance"),
  loungeTable("L3", 8, 6, "Quiet corner by the mirrors, furthest from the river"),
];

export type Look = { position: [number, number, number]; yaw: number; pitch: number };

/** What a guest sees from a seat: their natural facing, turned towards the river. */
export function seatLook(table: Table, seatIndex: number): Look {
  const seat = table.seats[seatIndex];
  const forwardX = -Math.sin(seat.rotation);
  const forwardZ = -Math.cos(seat.rotation);
  const x = forwardX * 0.55;
  const z = forwardZ * 0.55 - 1;
  return {
    position: [seat.x + forwardX * 0.1, table.zone === "bar" ? 1.5 : 1.25, seat.z + forwardZ * 0.1],
    yaw: Math.atan2(-x, -z),
    pitch: -0.09,
  };
}
