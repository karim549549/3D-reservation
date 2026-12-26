"use client";

import { useMemo } from "react";
import { BAR, FLOOR, TABLES, type Seat, type Table } from "@/lib/venue";
import { Instances, Parts, seededRandom } from "./instances";
import type { MoodSettings } from "./moods";

const WOOD = "#94704e";
const DARK_WOOD = "#54402f";
const RED = "#8e1f2b";
const WEAVE = "#7d6a52";
const CUSHION = "#cdbb9d";
const GREEN = "#6f8f3c";
const WHITE = "#e9e4da";
const STONE = "#24262a";

const LAMPS: [number, number][] = [
  [-10.5, -8.4], [-0.7, -8.4], [6.4, -8.4], [10.4, -3.7], [10.3, 7.4], [-10.2, 7.3],
];
const PLANTS: [number, number][] = [
  [-10.3, -2.4], [-10.3, 0.6], [-10.3, 3.8], [-5.4, -2.3], [5.2, -2.3], [5, 7.2], [-5.4, 7.2],
];

function chair(boxes: Parts, seat: Seat, frame: string) {
  boxes.at(seat.x, seat.z, seat.rotation)
    .add([0, 0.42, 0], [0.56, 0.1, 0.58], CUSHION)
    .add([0, 0.72, 0.32], [0.56, 0.56, 0.05], WEAVE, [0.22, 0, 0]);
  for (const side of [-0.31, 0.31]) {
    boxes
      .add([side, 0.31, -0.26], [0.05, 0.62, 0.05], frame)
      .add([side, 0.42, 0.33], [0.05, 0.86, 0.05], frame, [0.22, 0, 0])
      .add([side, 0.62, 0.02], [0.06, 0.04, 0.68], frame);
  }
}

function stool(boxes: Parts, seat: Seat) {
  boxes.at(seat.x, seat.z, seat.rotation)
    .add([0, 0.76, 0], [0.44, 0.05, 0.42], WEAVE)
    .add([0, 0.98, 0.21], [0.42, 0.26, 0.04], WEAVE, [0.12, 0, 0]);
  for (const x of [-0.2, 0.2]) {
    for (const z of [-0.18, 0.18]) boxes.add([x, 0.37, z], [0.045, 0.74, 0.045], WHITE);
    boxes.add([x, 0.28, 0], [0.03, 0.03, 0.36], WHITE);
  }
}

function sofa(boxes: Parts, x: number, z: number, rotation: number) {
  boxes.at(x, z, rotation)
    .add([0, 0.28, 0], [2.1, 0.08, 0.7], WHITE)
    .add([0, 0.4, 0], [2, 0.16, 0.66], CUSHION)
    .add([0, 0.72, 0.34], [2, 0.5, 0.1], WEAVE, [0.2, 0, 0]);
  for (const side of [-1.05, 1.05]) boxes.add([side, 0.42, 0], [0.07, 0.5, 0.72], WOOD);
  for (const side of [-0.65, 0, 0.65]) {
    boxes.add([side + 0.12, 0.62, 0.22], [0.36, 0.34, 0.1], GREEN, [0.3, 0, 0.1]);
  }
}

function setTable(boxes: Parts, rounds: Parts, table: Table) {
  const height = table.zone === "lounge" ? 0.56 : 0.68;
  boxes.at(table.x, table.z)
    .add([0, height, 0], [table.width, 0.06, table.depth], WOOD);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      boxes.add([(x * (table.width - 0.14)) / 2, height / 2, (z * (table.depth - 0.14)) / 2], [0.07, height, 0.07], DARK_WOOD);
    }
  }
  rounds.at(0, 0);
  for (const seat of table.seats) {
    const x = table.x + Math.sign(seat.x - table.x) * (table.width / 2 - 0.2);
    rounds
      .add([x, height + 0.04, seat.z], [0.14, 0.015, 0.14], WHITE)
      .add([x * 0.8 + table.x * 0.2, height + 0.09, seat.z + 0.2], [0.035, 0.12, 0.035], "#9fc0c4");
  }
}

function buildFurniture() {
  const boxes = new Parts();
  const rounds = new Parts();

  for (const table of TABLES) {
    if (table.zone === "bar") {
      table.seats.forEach((seat) => stool(boxes, seat));
      continue;
    }
    setTable(boxes, rounds, table);
    if (table.capacity === 6) {
      sofa(boxes, table.x - 1.15, table.z, -Math.PI / 2);
      sofa(boxes, table.x + 1.15, table.z, Math.PI / 2);
    } else {
      table.seats.forEach((seat) => chair(boxes, seat, table.zone === "lounge" ? WHITE : RED));
    }
  }

  // Square bar: dark stone with timber strips, open in the middle.
  boxes.at(BAR.x, BAR.z);
  const halfW = BAR.width / 2;
  const halfD = BAR.depth / 2;
  for (const s of [-1, 1]) {
    boxes
      .add([0, 0.52, s * (halfD - 0.3)], [BAR.width - 0.1, 1.04, 0.5], STONE)
      .add([0, 1.07, s * (halfD - 0.28)], [BAR.width + 0.1, 0.06, 0.72], "#111317")
      .add([s * (halfW - 0.3), 0.52, 0], [0.5, 1.04, BAR.depth - 0.1], STONE)
      .add([s * (halfW - 0.28), 1.07, 0], [0.72, 0.06, BAR.depth], "#111317");
    for (let x = -halfW + 0.5; x < halfW; x += 0.75) boxes.add([x, 0.52, s * (halfD - 0.03)], [0.16, 0.85, 0.04], WOOD);
    for (let z = -halfD + 0.45; z < halfD; z += 0.7) boxes.add([s * (halfW - 0.03), 0.52, z], [0.04, 0.85, 0.16], WOOD);
  }
  const random = seededRandom(5);
  const glassTones = ["#3f6b3a", "#a8752e", "#d9d2c0", "#7a2430", "#355a66"];
  rounds.at(BAR.x, BAR.z);
  boxes.add([0, 0.5, 0], [2.6, 1, 0.5], STONE);
  for (let x = -1.2; x <= 1.2; x += 0.13) {
    rounds.add([x, 1.15, random() * 0.3 - 0.15], [0.04, 0.24 + random() * 0.1, 0.04], glassTones[Math.floor(random() * 5)]);
  }

  // Tripod lamp legs and plant pots.
  boxes.at(0, 0);
  rounds.at(0, 0);
  for (const [x, z] of LAMPS) {
    boxes
      .add([x - 0.13, 0.62, z], [0.045, 1.3, 0.045], WOOD, [0, 0, 0.28])
      .add([x + 0.13, 0.62, z], [0.045, 1.3, 0.045], WOOD, [0, 0, -0.28])
      .add([x, 0.62, z + 0.1], [0.045, 1.3, 0.045], WOOD, [-0.2, 0, 0]);
  }
  for (const [x, z] of PLANTS) rounds.add([x, 0.24, z], [0.27, 0.48, 0.27], RED);

  return { boxes: boxes.items, rounds: rounds.items };
}

function buildStructure() {
  const base = new Parts();
  const { minX, maxX, minZ, maxZ, glassZ } = FLOOR;
  const width = maxX - minX;

  base.add([0, -7.1, (minZ + maxZ) / 2], [width, 13.8, maxZ - minZ], "#a89a86");
  base.add([0, -0.1, (glassZ + maxZ) / 2], [width, 0.18, maxZ - glassZ], "#1f2125");
  // Timber decking on the terrace and under the side seating.
  for (let z = minZ + 0.08; z < glassZ; z += 0.16) {
    base.add([0, -0.05, z], [width, 0.1, 0.145], z % 0.48 < -0.2 ? "#63503f" : "#6e5a47");
  }
  for (const x of [-8.3, 8.3]) base.add([x, 0, (glassZ + maxZ) / 2], [5.3, 0.03, maxZ - glassZ - 0.1], "#67533f");

  // Railing posts and handrail.
  base.add([0, 1.04, minZ + 0.06], [width, 0.05, 0.07], "#c9c4ba");
  for (let x = minX; x <= maxX; x += 2.2) base.add([x, 0.5, minZ + 0.06], [0.04, 1, 0.04], "#b5b0a6");
  for (const x of [minX, maxX]) base.add([x, 1.04, (minZ + glassZ) / 2], [0.07, 0.05, glassZ - minZ], "#c9c4ba");

  // Pergola posts and the beam over the glass line.
  for (const x of [-10.7, -5.4, 0, 5.4, 10.7]) base.add([x, 1.55, glassZ], [0.24, 3.1, 0.24], WOOD);
  base.add([0, 3.1, glassZ], [width, 0.26, 0.26], WOOD);
  base.add([minX, 1.6, (glassZ + maxZ) / 2], [0.12, 3.2, maxZ - glassZ], "#26351f");
  base.add([maxX, 1.6, (glassZ + maxZ) / 2], [0.12, 3.2, maxZ - glassZ], "#1c1a19");

  // Framed mirrors in the lounge.
  for (const z of [2.4, 6]) {
    base.add([maxX - 0.1, 1.85, z], [0.08, 1.1, 2.3], WOOD);
    base.add([maxX - 0.15, 1.85, z], [0.04, 0.8, 2], "#59646b");
  }

  // Hidden in the overview so guests can look down into the room.
  const shell = new Parts();
  shell.add([0, 1.6, maxZ], [width, 3.2, 0.12], "#1c1a19");
  for (let z = glassZ + 2.2; z < maxZ; z += 2.2) shell.add([0, 3.12, z], [width, 0.22, 0.18], WOOD);
  for (const x of [-10.7, -5.4, 0, 5.4, 10.7]) shell.add([x, 3.26, (glassZ + maxZ) / 2], [0.2, 0.2, maxZ - glassZ], WOOD);
  for (let z = glassZ + 0.3; z < maxZ; z += 0.32) shell.add([0, 3.42, z], [width, 0.05, 0.12], "#86674a");

  return { base: base.items, shell: shell.items };
}

function buildFoliage() {
  const random = seededRandom(11);
  const leaves = new Parts();
  const greens = ["#3f6a2c", "#527d35", "#2f5526", "#6a8f42", "#406b3a"];
  const pick = () => greens[Math.floor(random() * greens.length)];

  for (let i = 0; i < 1500; i++) {
    const size = 0.1 + random() * 0.14;
    leaves.add(
      [FLOOR.minX + 0.12 + random() * 0.16, random() * 3.15, FLOOR.glassZ + 0.15 + random() * 10.7],
      [size * 0.5, size, size],
      pick(),
      [random() * 3, random() * 3, random() * 3],
    );
  }
  for (const [x, z] of PLANTS) {
    for (let i = 0; i < 13; i++) {
      const reach = 0.5 + random() * 0.25;
      leaves.at(x, z, (i / 13) * Math.PI * 2 + random() * 0.3, 0.5);
      leaves.add([reach * 0.62, reach * (0.5 + random() * 0.6), 0], [reach, 0.02, 0.09], pick(), [0, 0, 0.5 + random() * 0.5]);
    }
  }
  return leaves.items;
}

function GlassPanels() {
  const { minX, maxX, minZ, glassZ } = FLOOR;
  const glass = (
    <meshStandardMaterial color="#bcd6dc" transparent opacity={0.13} roughness={0.05} metalness={0.3} depthWrite={false} />
  );
  return (
    <>
      <mesh position={[0, 0.52, minZ + 0.06]}>
        <boxGeometry args={[maxX - minX, 0.96, 0.015]} />
        {glass}
      </mesh>
      {[minX, maxX].map((x) => (
        <mesh key={x} position={[x, 0.52, (minZ + glassZ) / 2]}>
          <boxGeometry args={[0.015, 0.96, glassZ - minZ]} />
          {glass}
        </mesh>
      ))}
      {/* The middle two bays are folded open, as in the photos. */}
      {[-8.05, 8.05].map((x) => (
        <mesh key={x} position={[x, 1.5, glassZ]}>
          <boxGeometry args={[5.05, 2.95, 0.02]} />
          {glass}
        </mesh>
      ))}
    </>
  );
}

export function VenueModel({ mood, seated }: { mood: MoodSettings; seated: boolean }) {
  const furniture = useMemo(() => buildFurniture(), []);
  const structure = useMemo(() => buildStructure(), []);
  const foliage = useMemo(() => buildFoliage(), []);

  return (
    <>
      <Instances items={structure.base} shadows>
        <boxGeometry />
        <meshStandardMaterial roughness={0.75} />
      </Instances>
      <group visible={seated}>
        <Instances items={structure.shell}>
          <boxGeometry />
          <meshStandardMaterial roughness={0.8} />
        </Instances>
      </group>
      <Instances items={furniture.boxes} shadows>
        <boxGeometry />
        <meshStandardMaterial roughness={0.7} />
      </Instances>
      <Instances items={furniture.rounds}>
        <cylinderGeometry args={[1, 0.9, 1, 16]} />
        <meshStandardMaterial roughness={0.35} />
      </Instances>
      <Instances items={foliage}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial flatShading roughness={0.9} />
      </Instances>
      <GlassPanels />
      {LAMPS.map(([x, z], i) => (
        <group key={i} position={[x, 1.42, z]}>
          <mesh>
            <cylinderGeometry args={[0.3, 0.32, 0.3, 24]} />
            <meshStandardMaterial color="#f3e3c4" emissive="#ffb45e" emissiveIntensity={mood.lamps * 1.4} />
          </mesh>
          {i < 5 && <pointLight color="#ffc48a" intensity={mood.lamps * 7} distance={11} decay={1.8} />}
        </group>
      ))}
      <pointLight position={[0, 2.8, 1.5]} color="#ffcb98" intensity={mood.lamps * 11} distance={12} decay={1.8} />
      <pointLight position={[-8.4, 2.8, 3]} color="#ffcb98" intensity={mood.lamps * 8} distance={10} decay={1.8} />
    </>
  );
}
