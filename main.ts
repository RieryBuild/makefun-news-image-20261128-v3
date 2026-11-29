// The World in One Day — 48 stories, Saturday 28 November 2026.
// Copies the entry image (entry.png, held in this repo) to the output
// directory after validating it is a real PNG within the bounty caps:
// at most 1 MiB and at most 1024x1024 px. Pure Node 22 built-ins, no
// network, deterministic: both runs write the same bytes.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1024 * 1024;
const MAX_DIM = 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

const here: string = dirname(fileURLToPath(import.meta.url));
const source: string = join(here, "entry.png");
const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target: string = join(outDir, "entry.png");

const bytes: Buffer = readFileSync(source);
if (bytes.length > MAX_BYTES) {
  fail(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
}
if (bytes.length < 33 || !bytes.subarray(0, 8).equals(PNG_MAGIC)) {
  fail("entry.png is not a PNG (bad magic bytes)");
}
if (bytes.toString("ascii", 12, 16) !== "IHDR") {
  fail("entry.png has no IHDR chunk where the first chunk must be");
}
const width: number = bytes.readUInt32BE(16);
const height: number = bytes.readUInt32BE(20);
if (width > MAX_DIM || height > MAX_DIM) {
  fail(`entry.png is ${width}x${height}, over the 1024x1024 cap`);
}
// A PNG that ends without its IEND trailer is truncated: magic + IHDR
// alone would not catch it, so require the 12-byte IEND record at the end.
const IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
if (bytes.length < 45 || !bytes.subarray(bytes.length - 12).equals(IEND)) {
  fail("entry.png has no IEND trailer (truncated file)");
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);
const written: number = statSync(target).size;
if (written !== bytes.length) {
  fail(`wrote ${written} bytes, expected ${bytes.length}`);
}
console.log(`ok: entry.png ${width}x${height} ${bytes.length} bytes -> ${target}`);
