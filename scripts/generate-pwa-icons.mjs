/**
 * Generates crisp 2x-supersampled anti-aliased PNG raster icons for the original
 * sculpted Offdue "od" botanical monogram (open obligation loop + rising release stem
 * + progress crescent + leaf-seed apex). Zero external dependencies (pure Node.js zlib).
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
  const x = nx * 64;
  const y = ny * 64;

  // Rounded squircle silhouette (full bleed for maskable Android adaptive icons)
  if (!maskable) {
    const r = 17;
    const dx = Math.max(0, Math.abs(x - 32) - (32 - r));
    const dy = Math.max(0, Math.abs(y - 32) - (32 - r));
    if (Math.hypot(dx, dy) > r) return [0, 0, 0, 0];
  }

  // Deep diagonal Botanical forest gradient (#1E7B4C -> #134530 -> #0C261B)
  const t = Math.max(0, Math.min(1, (x + y - 8) / 112));
  let cr = t < 0.56 ? 30 * (1 - t / 0.56) + 19 * (t / 0.56) : 19 * (1 - (t - 0.56) / 0.44) + 12 * ((t - 0.56) / 0.44);
  let cg = t < 0.56 ? 123 * (1 - t / 0.56) + 69 * (t / 0.56) : 69 * (1 - (t - 0.56) / 0.44) + 38 * ((t - 0.56) / 0.44);
  let cb = t < 0.56 ? 76 * (1 - t / 0.56) + 48 * (t / 0.56) : 48 * (1 - (t - 0.56) / 0.44) + 27 * ((t - 0.56) / 0.44);

  // Upper-right luminous mint radial glow (#C9E8B0 @ 34%)
  const gDist = Math.hypot(x - 48, y - 14) / 46;
  if (gDist < 1) {
    const ga = (1 - gDist) * 0.34;
    cr = cr * (1 - ga) + 201 * ga;
    cg = cg * (1 - ga) + 232 * ga;
    cb = cb * (1 - ga) + 176 * ga;
  }

  // Restrained luminous edge rim on non-maskable icons
  if (!maskable) {
    const r = 16.25;
    const dx = Math.max(0, Math.abs(x - 32) - (32 - r));
    const dy = Math.max(0, Math.abs(y - 32) - (32 - r));
    const edge = Math.hypot(dx, dy);
    if (edge > 15.2 && edge < 16.8) {
      cr = cr * 0.76 + 201 * 0.24;
      cg = cg * 0.76 + 232 * 0.24;
      cb = cb * 0.76 + 176 * 0.24;
    }
  }

  // Safe-zone scaling for Android maskable icons (0.68 inside inner safe circle)
  const s = maskable ? 0.68 : 1.0;
  const lx = 32 + (x - 32) / s;
  const ly = 32 + (y - 32) / s;

  // Sculpted "od" monogram bowl: center (26.65, 34.5), radius ~13.8
  const bowlDist = Math.abs(Math.hypot(lx - 26.65, ly - 34.5) - 13.75);
  // Rising "d" stem: (40.5, 34.5) -> (40.5, 19.2)
  const stemDist = distToSegment(lx, ly, 40.5, 34.5, 40.5, 19.2);
  if (Math.min(bowlDist, stemDist) <= 2.8) {
    const lt = Math.max(0, Math.min(1, (lx - 12 + (48 - ly)) / 72));
    cr = 205 * (1 - lt) + 248 * lt;
    cg = 238 * (1 - lt) + 250 * lt;
    cb = 219 * (1 - lt) + 244 * lt;
  }

  // Secondary progress crescent echoing right curve (exact trig endpoints)
  const arcCenterX = 33.5;
  const arcCenterY = 26.9;
  const rArc = 15.6;
  const a1 = (-34 * Math.PI) / 180;
  const a2 = (35 * Math.PI) / 180;
  const ad = Math.hypot(lx - arcCenterX, ly - arcCenterY);
  const aDeg = (Math.atan2(ly - arcCenterY, lx - arcCenterX) * 180) / Math.PI;
  const onCrescent = aDeg >= -34 && aDeg <= 35 && Math.abs(ad - rArc) <= 1.8;
  const capTop = Math.hypot(lx - (arcCenterX + rArc * Math.cos(a1)), ly - (arcCenterY + rArc * Math.sin(a1))) <= 1.8;
  const capBot = Math.hypot(lx - (arcCenterX + rArc * Math.cos(a2)), ly - (arcCenterY + rArc * Math.sin(a2))) <= 1.8;
  if (onCrescent || capTop || capBot) {
    cr = 201; cg = 232; cb = 176; // #C9E8B0
  }

  // Leaf-seed apex dot floating cleanly above stem at (40.5, 11.2)
  if (Math.hypot(lx - 40.5, ly - 11.2) <= 2.9) {
    cr = 201; cg = 232; cb = 176; // #C9E8B0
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
console.log("Generated supersampled sculpted 'od' icons: icon-192.png, icon-512.png, icon-maskable-512.png");
