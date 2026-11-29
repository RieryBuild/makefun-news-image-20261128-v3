// news-image-20261128 v3 — "The World in One Day" (48 stories).
// The entry is the PNG beside this file: a one-day world-news broadsheet for
// Saturday 28 November 2026 — three hero stories, twelve panels, a 33-item
// ALSO list, a world map with 15 pins, a big-number strip, a UTC spine, and a
// DATE CHECK note. This program copies that image to /output/entry.png, the
// file the judge sees. Node 22, standard library only. No network.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/** Width and height from a PNG's IHDR chunk, or null when it is not a PNG. */
function pngSize(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  for (let i = 0; i < PNG_MAGIC.length; i++) {
    if (buf[i] !== PNG_MAGIC[i]) return null;
  }
  if (buf.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const source = new URL("./entry.png", import.meta.url);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.png");

let bytes: Buffer;
try {
  bytes = readFileSync(source);
} catch {
  fail(`entry.png not found beside main.ts (${source.pathname})`);
}
const size = pngSize(bytes);
if (size === null) fail("entry.png is not a PNG (bad magic bytes or no IHDR)");
if (bytes.length > MAX_BYTES) {
  fail(
    `entry.png is ${bytes.length.toLocaleString("en-US")} bytes ` +
      `(gate max ${MAX_BYTES.toLocaleString("en-US")})`,
  );
}
if (size.width > MAX_SIDE || size.height > MAX_SIDE) {
  fail(`entry.png is ${size.width}x${size.height} (gate max ${MAX_SIDE}x${MAX_SIDE})`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);
console.log(
  `main.ts: wrote ${target} ` +
    `(${bytes.length.toLocaleString("en-US")} bytes, ${size.width}x${size.height} PNG)`,
);
