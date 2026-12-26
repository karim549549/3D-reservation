// Prepares the baked model and its textures for the web: node modeling/optimize.mjs
import { copyFileSync, statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, draco, prune, weld } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import sharp from "sharp";

const raw = new URL("./out/", import.meta.url);
const out = new URL("../public/venue/", import.meta.url);
const path = (base, name) => decodeURIComponent(new URL(name, base).pathname).replace(/^\/([A-Za-z]:)/, "$1");
const MOODS = ["morning", "day", "dusk", "night"];

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "draco3d.encoder": await draco3d.createEncoderModule() });
const doc = await io.read(path(raw, "rooftop.glb"));

// The lighting is baked, so shading normals and Blender's own colour layers are dead weight.
for (const mesh of doc.getRoot().listMeshes()) {
  for (const part of mesh.listPrimitives()) {
    for (const name of part.listSemantics()) {
      if (name === "NORMAL" || name === "TANGENT" || name.startsWith("COLOR_")) part.setAttribute(name, null);
    }
  }
}
await doc.transform(dedup(), weld(), prune({ keepAttributes: true }),
  draco({ quantizePosition: 14, quantizeTexcoord: 13, quantizeColor: 8, quantizeGeneric: 8 }));
await io.write(path(out, "rooftop.glb"), doc);

for (const mood of MOODS) {
  copyFileSync(path(raw, `atlas-${mood}.webp`), path(out, `atlas-${mood}.webp`));
  for (const name of [`atlas-${mood}`, `backdrop-${mood}`]) {
    // Half size for phones: a quarter of the graphics memory.
    const half = Math.round((await sharp(path(out, `${name}.webp`)).metadata()).width / 2);
    await sharp(path(out, `${name}.webp`)).resize(half).webp({ quality: 82 }).toFile(path(out, `${name}-small.webp`));
  }
}
console.log("rooftop.glb", statSync(path(out, "rooftop.glb")).size);
