/**
 * Generates the PWA icon set without any image dependency.
 * Run with `npm run icons`.
 *
 * The artwork is a cream arch bridge against an ink-green night, with the Setu
 * red sun. Everything is drawn at 4x and downsampled for smooth edges.
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "icons");

const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(size, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  }

  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const INK_TOP = [29, 42, 34];
const INK_BOTTOM = [12, 18, 16];
const CREAM = [242, 236, 227];
const RED = [179, 32, 42];
const JADE = [56, 122, 104];

function mix(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function scene(x, y) {
  // Normalised coordinates with a little air around the bridge.
  let colour = mix(INK_TOP, INK_BOTTOM, Math.min(1, Math.max(0, y)));

  // The red sun, high on the right.
  const sunDistance = Math.hypot(x - 0.705, y - 0.295);
  if (sunDistance <= 0.112) colour = RED;
  else if (sunDistance <= 0.15) colour = mix(colour, CREAM, 0.16);

  // Water lines.
  for (const [lineY, alpha, from, to] of [
    [0.79, 0.18, 0.16, 0.84],
    [0.845, 0.12, 0.24, 0.76],
    [0.9, 0.08, 0.34, 0.66],
  ]) {
    if (Math.abs(y - lineY) < 0.0035 && x > from && x < to) {
      colour = mix(colour, JADE, alpha);
    }
  }

  // Cables from the tower tops to the middle of the deck.
  const cable =
    Math.min(
      distanceToSegment(x, y, 0.195, 0.425, 0.5, 0.625),
      distanceToSegment(x, y, 0.805, 0.425, 0.5, 0.625),
    ) < 0.0045;
  if (cable) colour = mix(colour, CREAM, 0.82);

  // Suspender cables.
  for (const sx of [0.29, 0.36, 0.43, 0.57, 0.64, 0.71]) {
    const startY = 0.625 - (Math.abs(0.5 - sx) / 0.305) * 0.2;
    if (Math.abs(x - sx) < 0.0022 && y > startY && y < 0.623) {
      colour = mix(colour, CREAM, 0.45);
    }
  }

  // Bridge deck.
  if (x >= 0.095 && x <= 0.905 && y >= 0.615 && y <= 0.658) {
    colour = CREAM;
  }

  // Towers.
  if (
    ((x >= 0.152 && x <= 0.238) || (x >= 0.762 && x <= 0.848)) &&
    y >= 0.395 &&
    y <= 0.72
  ) {
    colour = CREAM;
  }

  // The stone arch below the deck.
  const archDistance = Math.hypot(x - 0.5, y - 0.66);
  if (archDistance >= 0.155 && archDistance <= 0.197 && y >= 0.66) {
    colour = mix(colour, CREAM, 0.9);
  }

  return colour;
}

function render(size, { maskable = false } = {}) {
  const supersample = 4;
  const rgba = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.78 : 1;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < supersample; sy += 1) {
        for (let sx = 0; sx < supersample; sx += 1) {
          let x = (px + (sx + 0.5) / supersample) / size;
          let y = (py + (sy + 0.5) / supersample) / size;
          x = 0.5 + (x - 0.5) / scale;
          y = 0.5 + (y - 0.5) / scale;
          const [cr, cg, cb] = scene(x, y);
          r += cr;
          g += cg;
          b += cb;
        }
      }
      const samples = supersample * supersample;
      const offset = (py * size + px) * 4;
      rgba[offset] = Math.round(r / samples);
      rgba[offset + 1] = Math.round(g / samples);
      rgba[offset + 2] = Math.round(b / samples);
      rgba[offset + 3] = 255;
    }
  }

  return encodePng(size, rgba);
}

mkdirSync(OUT, { recursive: true });

const files = [
  ["icon-192.png", 192, {}],
  ["icon-512.png", 512, {}],
  ["icon-maskable-512.png", 512, { maskable: true }],
  ["apple-touch-icon.png", 180, {}],
];

for (const [name, size, options] of files) {
  writeFileSync(path.join(OUT, name), render(size, options));
  console.log(`wrote public/icons/${name} (${size}×${size})`);
}
