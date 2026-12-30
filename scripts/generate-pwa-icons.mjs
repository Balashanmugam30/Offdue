/**
 * Generates crisp 2x-supersampled anti-aliased PNG raster icons for the final Offdue
 * brand mark (incomplete botanical progress circle + resolved checkmark + glow dot).
 * Zero external dependencies (pure Node.js zlib).
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { resolve } from "node:path";

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([signature, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function samplePixel(nx, ny, maskable) {
  // Normalized coordinate space: 0..64 matching public/icons/icon.svg
  const x = nx * 64;
  const y = ny * 64;

  // Rounded square mask (full bleed for maskable Android adaptive icons)
  if (!maskable) {
    const r = 16;
    const dx = Math.max(0, Math.abs(x - 32) - (32 - r));
    const dy = Math.max(0, Math.abs(y - 32) - (32 - r));
    if (Math.hypot(dx, dy) > r) return [0, 0, 0, 0];
  }

  // Diagonal forest gradient (#228552 -> #133D2B)
  const t = Math.max(0, Math.min(1, (x + y - 12) / 106));
  let cr = 34 * (1 - t) + 19 * t;
  let cg = 133 * (1 - t) + 61 * t;
  let cb = 82 * (1 - t) + 43 * t;

  // Top-right botanical radial illumination (#A8D99A @ 34%)
  const gDist = Math.hypot(x - 50, y - 12) / 44;
  if (gDist < 1) {
    const ga = (1 - gDist) * 0.34;
    cr = cr * (1 - ga) + 168 * ga;
    cg = cg * (1 - ga) + 217 * ga;
    cb = cb * (1 - ga) + 154 * ga;
  }

  // Subtle edge rim highlight on non-maskable icons
  if (!maskable) {
    const borderDist = Math.min(x, 64 - x, y, 64 - y);
    if (borderDist < 1.5 && borderDist >= 0.4) {
      cr = cr * 0.8 + 189 * 0.2;
      cg = cg * 0.8 + 230 * 0.2;
      cb = cb * 0.8 + 174 * 0.2;
    }
  }

  // Safe-zone scaling (maskable uses 0.72 to keep mark inside 66% inner circle)
  const s = maskable ? 0.72 : 1.0;
  const lx = 32 + (x - 32) / s;
  const ly = 32 + (y - 32) / s;

  // Incomplete circular progress arc: center (32,32), radius 17, gap -65..-23 deg
  const dx = lx - 32;
  const dy = ly - 32;
  const dist = Math.hypot(dx, dy);
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const inGap = deg > -65 && deg < -23;
  const arcHalf = 2.2;
  const cap1 = { x: 32 + 17 * Math.cos((-65 * Math.PI) / 180), y: 32 + 17 * Math.sin((-65 * Math.PI) / 180) };
  const cap2 = { x: 32 + 17 * Math.cos((-23 * Math.PI) / 180), y: 32 + 17 * Math.sin((-23 * Math.PI) / 180) };
  const onArc = (!inGap && Math.abs(dist - 17) <= arcHalf) || Math.hypot(lx - cap1.x, ly - cap1.y) <= arcHalf || Math.hypot(lx - cap2.x, ly - cap2.y) <= arcHalf;
  if (onArc) {
    cr = 205; cg = 238; cb = 219; // #CDEEDB
  }

  // Ascending completion stroke (23.5,32.8 -> 29.6,38.9 -> 47.8,20.6)
  const dCheck = Math.min(
    distToSegment(lx, ly, 23.5, 32.8, 29.6, 38.9),
    distToSegment(lx, ly, 29.6, 38.9, 47.8, 20.6)
  );
  if (dCheck <= 2.35) {
    cr = 253; cg = 253; cb = 252; // #FDFDFC
  }

  // Botanical resolution node dot at completion tip
  if (Math.hypot(lx - 47.8, ly - 20.6) <= 2.2) {
    cr = 168; cg = 217; cb = 154; // #A8D99A
  }

  return [Math.round(cr), Math.round(cg), Math.round(cb), 255];
}

function renderSupersampledIcon(size, maskable) {
  const buf = Buffer.alloc(size * size * 4);
  const offsets = [0.25, 0.75];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0, g = 0, b = 0, a = 0;
      for (const oy of offsets) {
        for (const ox of offsets) {
          const [sr, sg, sb, sa] = samplePixel((x + ox) / size, (y + oy) / size, maskable);
          r += sr * sa;
          g += sg * sa;
          b += sb * sa;
          a += sa;
        }
      }
      const idx = (y * size + x) * 4;
      if (a > 0) {
        buf[idx] = Math.round(r / a);
        buf[idx + 1] = Math.round(g / a);
        buf[idx + 2] = Math.round(b / a);
        buf[idx + 3] = Math.round(a / 4);
      }
    }
  }
  return encodePng(size, size, buf);
}

const outDir = resolve(process.cwd(), "public/icons");
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, "icon-192.png"), renderSupersampledIcon(192, false));
writeFileSync(resolve(outDir, "icon-512.png"), renderSupersampledIcon(512, false));
writeFileSync(resolve(outDir, "icon-maskable-512.png"), renderSupersampledIcon(512, true));
console.log("Generated supersampled icon-192.png, icon-512.png, icon-maskable-512.png");
