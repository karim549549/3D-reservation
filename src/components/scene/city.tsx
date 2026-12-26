"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Instances, Parts, seededRandom } from "./instances";
import type { MoodSettings } from "./moods";

const WATER_Y = -14;
const NEAR_BANK_Z = -26;
const FAR_BANK_Z = -340;
const GROUND_Y = -12.5;

const cityVertex = /* glsl */ `
  varying vec3 vLocal;
  varying vec3 vFace;
  varying vec3 vTint;
  varying float vDistance;
  void main() {
    vec4 local = instanceMatrix * vec4(position, 1.0);
    vec4 world = modelMatrix * local;
    vLocal = local.xyz;
    vFace = normal;
    vTint = vec3(1.0);
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor;
    #endif
    vDistance = distance(world.xyz, cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const cityFragment = /* glsl */ `
  uniform float uWindows;
  uniform float uFacade;
  uniform float uRipple;
  uniform vec3 uHaze;
  varying vec3 vLocal;
  varying vec3 vFace;
  varying vec3 vTint;
  varying float vDistance;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 surface = abs(vFace.x) > 0.5 ? vLocal.zy : vLocal.xy;
    surface.x += uRipple * (sin(vLocal.y * 2.6) + 0.6 * sin(vLocal.y * 6.1));
    vec2 grid = surface / vec2(3.0, 3.4);
    vec2 cell = floor(grid);
    vec2 f = fract(grid);
    float pane = step(0.2, f.x) * step(f.x, 0.8) * step(0.25, f.y) * step(f.y, 0.78);
    pane *= 1.0 - step(0.5, abs(vFace.y));
    float shade = abs(vFace.x) > 0.5 ? 0.72 : 1.0;
    vec3 color = vTint * uFacade * shade * (1.0 - pane * 0.35);
    float lit = step(1.0 - uWindows, hash(cell + floor(vTint.rg * 90.0)));
    vec3 glow = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.86, 0.62), hash(cell.yx + 3.0));
    color = mix(color, glow * 1.15, pane * lit);
    color = mix(color, uHaze, clamp(vDistance / 1100.0, 0.0, 0.6));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const skyVertex = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Mirrored below the horizon so the translucent water picks up the sky colour.
const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  varying vec3 vDirection;
  void main() {
    float h = pow(clamp(abs(vDirection.y) * 1.7, 0.0, 1.0), 0.65);
    gl_FragColor = vec4(mix(uHorizon, uTop, h), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function buildSkyline() {
  const random = seededRandom(7);
  const city = new Parts();
  const tones = ["#b9a68c", "#a8957d", "#c7b79d", "#8f8578", "#9c9690", "#b08f74"];
  const block = (x: number, z: number, w: number, h: number, d: number, color: string) =>
    city.add([x, GROUND_Y + h / 2, z], [w, h, d], color);

  for (let row = 0; row < 3; row++) {
    for (let x = -620; x < 700; x += 20 + random() * 16) {
      const h = 9 + random() * 15 + row * 8 + (random() > 0.92 ? 24 : 0);
      block(x, FAR_BANK_Z - 22 - row * 42 - random() * 12, 15 + random() * 14, h, 18, tones[Math.floor(random() * tones.length)]);
    }
  }
  // The pair of stepped towers almost opposite the terrace.
  for (const x of [-74, -34]) {
    block(x, FAR_BANK_Z - 14, 26, 76, 24, "#bd9a78");
    block(x, FAR_BANK_Z - 14, 19, 94, 18, "#c4a282");
    block(x, FAR_BANK_Z - 14, 11, 106, 11, "#cbaa8a");
  }
  block(-54, FAR_BANK_Z - 10, 80, 22, 24, "#b08f70");
  // The high-rise cluster further along the bank.
  for (const [x, h] of [[210, 62], [262, 78], [292, 70], [330, 84], [372, 58]] as const) {
    block(x, FAR_BANK_Z - 16, 26, h, 22, "#8c8a92");
  }
  // Neighbours on the Zamalek side.
  block(170, 14, 26, 74, 24, "#857a70");
  for (let i = 1; i < 9; i++) {
    block(18 + i * 17, 4, 13, 8 + random() * 5, 18, tones[i % tones.length]);
    block(-18 - i * 17, 4, 13, 8 + random() * 5, 18, tones[(i + 2) % tones.length]);
  }
  return city.items;
}

function buildStreetLights() {
  const lights = new Parts();
  for (let x = -560; x < 640; x += 13) {
    lights.add([x, GROUND_Y + 4, FAR_BANK_Z + 2], [0.9, 0.9, 0.9], "#ffc27a");
  }
  // Bridge lights far to the right.
  for (let z = FAR_BANK_Z; z < NEAR_BANK_Z; z += 11) {
    lights.add([560, GROUND_Y + 7, z], [1.4, 1.4, 1.4], "#ffd9a0");
  }
  return lights.items;
}

function buildTrees() {
  const random = seededRandom(21);
  const trees = new Parts();
  const greens = ["#2f4a2a", "#3b5a31", "#28402a", "#47653a"];
  for (let x = -260; x < 260; x += 5.5) {
    for (let i = 0; i < 3; i++) {
      const size = 2 + random() * 1.4;
      trees.add(
        [x + random() * 4, GROUND_Y + 3.4 + random() * 2, -21 + random() * 4],
        [size, size * 0.8, size],
        greens[Math.floor(random() * greens.length)],
      );
    }
  }
  return trees.items;
}

const waterVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// At grazing angles the water turns clearer, which lets the mirrored city show.
const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uSky;
  varying vec3 vWorld;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float waves(vec2 p) {
    float h = noise(p * vec2(0.10, 0.28) + uTime * vec2(0.10, 0.16)) * 0.55;
    h += noise(p.yx * vec2(0.75, 0.32) - uTime * vec2(0.28, 0.12)) * 0.3;
    h += noise(p * vec2(0.9, 1.7) + uTime * 0.45) * 0.15;
    return h;
  }
  void main() {
    vec3 toCamera = cameraPosition - vWorld;
    float range = length(toCamera);
    float grazing = 1.0 - clamp(toCamera.y / range, 0.0, 1.0);
    float calm = exp(-range / 260.0);
    float h = waves(vWorld.xz);
    float reflection = pow(grazing, 3.0);
    vec3 color = mix(uDeep, uSky, reflection * 0.45 + (h - 0.5) * 0.5 * calm);
    float alpha = clamp(mix(0.92, 0.5, reflection) + (h - 0.5) * 0.5, 0.35, 0.96);
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Skyline({ mood, ripple = 0 }: { mood: MoodSettings; ripple?: number }) {
  const buildings = useMemo(() => buildSkyline(), []);
  const lights = useMemo(() => buildStreetLights(), []);
  const uniforms = useMemo(() => ({
    uWindows: { value: mood.windows },
    uFacade: { value: mood.facade },
    uRipple: { value: ripple },
    uHaze: { value: new THREE.Color(mood.skyHorizon) },
  }), [mood, ripple]);

  return (
    <>
      <Instances items={buildings}>
        <boxGeometry />
        <shaderMaterial key={mood.skyTop} uniforms={uniforms} vertexShader={cityVertex} fragmentShader={cityFragment} />
      </Instances>
      {mood.lamps > 0 && (
        <Instances items={lights}>
          <sphereGeometry args={[0.6, 8, 6]} />
          <meshBasicMaterial />
        </Instances>
      )}
    </>
  );
}

function Water({ mood }: { mood: MoodSettings }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(mood.water) },
    uSky: { value: new THREE.Color(mood.skyHorizon) },
  }), [mood]);
  useFrame((_, delta) => {
    if (material.current) material.current.uniforms.uTime.value += delta;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, WATER_Y, (NEAR_BANK_Z + FAR_BANK_Z) / 2]}>
      <planeGeometry args={[2400, NEAR_BANK_Z - FAR_BANK_Z]} />
      <shaderMaterial
        key={mood.skyTop} ref={material} transparent uniforms={uniforms}
        vertexShader={waterVertex} fragmentShader={waterFragment}
      />
    </mesh>
  );
}

function Felucca({ x, z, speed }: { x: number; z: number; speed: number }) {
  const boat = useRef<THREE.Group>(null);
  const sail = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(7, 0.6);
    shape.lineTo(1.5, 13);
    shape.closePath();
    return shape;
  }, []);
  useFrame(({ clock }) => {
    if (boat.current) boat.current.position.x = ((x + clock.elapsedTime * speed + 240) % 480) - 240;
  });
  return (
    <group ref={boat} position={[x, WATER_Y, z]}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[10, 1, 2.4]} />
        <meshStandardMaterial color="#e8e0d2" />
      </mesh>
      <mesh position={[-3, 1.2, 0]}>
        <shapeGeometry args={[sail]} />
        <meshStandardMaterial color="#f3ece0" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function City({ mood }: { mood: MoodSettings }) {
  const trees = useMemo(() => buildTrees(), []);
  const sky = useMemo(() => ({
    uTop: { value: new THREE.Color(mood.skyTop) },
    uHorizon: { value: new THREE.Color(mood.skyHorizon) },
  }), [mood]);

  return (
    <>
      <mesh renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[1300, 32, 24]} />
        <shaderMaterial key={mood.skyTop} side={THREE.BackSide} depthWrite={false} uniforms={sky} vertexShader={skyVertex} fragmentShader={skyFragment} />
      </mesh>
      <Skyline mood={mood} />
      {/* An upside-down copy seen through the water stands in for a reflection. */}
      <group scale-y={-1} position-y={WATER_Y * 2}>
        <Skyline mood={mood} ripple={0.8} />
      </group>
      <Water mood={mood} />
      <Felucca x={-60} z={-95} speed={1.6} />
      <Felucca x={70} z={-150} speed={-1.1} />
      <mesh position={[0, GROUND_Y - 1, FAR_BANK_Z - 150]}>
        <boxGeometry args={[2400, 2, 300]} />
        <meshStandardMaterial color="#5d5648" />
      </mesh>
      <mesh position={[0, GROUND_Y - 1, 37]}>
        <boxGeometry args={[2400, 2, 126]} />
        <meshStandardMaterial color="#4b463f" />
      </mesh>
      <mesh position={[560, GROUND_Y + 4, (NEAR_BANK_Z + FAR_BANK_Z) / 2]}>
        <boxGeometry args={[12, 2, NEAR_BANK_Z - FAR_BANK_Z]} />
        <meshStandardMaterial color="#8a8279" />
      </mesh>
      <Instances items={trees}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial flatShading roughness={1} />
      </Instances>
    </>
  );
}
