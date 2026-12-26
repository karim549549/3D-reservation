// Makes a half-size copy of every 360-degree chair view for phones: T1-1-day-360.webp -> T1-1-day-360-small.webp
import { readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const dir = join(import.meta.dirname, "..", "public", "venue");
for (const name of readdirSync(dir).filter((f) => /-360\.webp$/.test(f))) {
  const out = name.replace("-360.webp", "-360-small.webp");
  const { width } = await sharp(join(dir, name)).metadata();
  await sharp(join(dir, name)).resize(Math.round(width / 2)).webp({ quality: 84 }).toFile(join(dir, out));
  console.log(out);
}
