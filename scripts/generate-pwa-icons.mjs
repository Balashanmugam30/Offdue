/**
 * Generates valid provisional PNG raster icons for the Offdue PWA manifest
 * using pure Node.js zlib (zero external dependencies).
 * Prompt 02 will replace these with final custom brand icon assets.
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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter None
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

function renderOffdueIcon(size, maskable) {
  const buf = Buffer.alloc(size * size * 4);
  const bgR = 0x1d, bgG = 0x73, bgB = 0x47; // #1d7347
  const fgR = 0xfd, fgG = 0xfd, fgB = 0xfc; // #fdfdfc
  const accentR = 0xcd, accentG = 0xee, accentB = 0xdb; // #cdeedb
  const cx = size / 2;
  const cy = size / 2;
  const cornerRadius = maskable ? 0 : size * 0.24;
  const scale = maskable ? 0.62 : 0.78;
  const ringR = size * 0.31 * scale;
  const stroke = Math.max(4, size * 0.055 * scale);

  // Checkmark motif coordinates inside normalized ring space
  const p1 = { x: cx - ringR * 0.34, y: cy + ringR * 0.02 };
  const p2 = { x: cx - ringR * 0.06, y: cy + ringR * 0.31 };
  const p3 = { x: cx + ringR * 0.96, y: cy - ringR * 0.7 };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const px = x + 0.5;
      const py = y + 0.5;

      // Rounded rect alpha
      let inside = true;
      if (cornerRadius > 0) {
        const dx = Math.max(0, Math.abs(px - cx) - (size / 2 - cornerRadius));
        const dy = Math.max(0, Math.abs(py - cy) - (size / 2 - cornerRadius));
        if (Math.hypot(dx, dy) > cornerRadius) inside = false;
      }
      if (!inside) {
        buf[idx + 3] = 0;
        continue;
      }

      // Base forest green background with subtle botanical highlight at top-right
      const rad = Math.hypot(px - size * 0.85, py - size * 0.15) / (size * 1.1);
      const glow = Math.max(0, 1 - rad) * 0.14;
      let r = Math.min(255, Math.round(bgR + glow * 85));
      let g = Math.min(255, Math.round(bgG + glow * 105));
      let b = Math.min(255, Math.round(bgB + glow * 65));

      // Incomplete circular progress arc (gap in upper-right quadrant)
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
      const inGap = angle > -68 && angle < -8;
      if (!inGap && Math.abs(dist - ringR) <= stroke / 2) {
        r = accentR;
        g = accentG;
        b = accentB;
      }

      // Subtle rounded caps for arc ends
      const cap1 = { x: cx + ringR * Math.cos((-68 * Math.PI) / 180), y: cy + ringR * Math.sin((-68 * Math.PI) / 180) };
      const cap2 = { x: cx + ringR * Math.cos((-8 * Math.PI) / 180), y: cy + ringR * Math.sin((-8 * Math.PI) / 180) };
      if (Math.hypot(px - cap1.x, py - cap1.y) <= stroke / 2 || Math.hypot(px - cap2.x, py - cap2.y) <= stroke / 2) {
        r = accentR;
        g = accentG;
        b = accentB;
      }

      // Checkmark stroke
      const dCheck = Math.min(
        distToSegment(px, py, p1.x, p1.y, p2.x, p2.y),
        distToSegment(px, py, p2.x, p2.y, p3.x, p3.y)
      );
      if (dCheck <= stroke * 0.52) {
        r = fgR;
        g = fgG;
        b = fgB;
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }
  return encodePng(size, size, buf);
}

const outDir = resolve(process.cwd(), "public/icons");
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, "icon-192.png"), renderOffdueIcon(192, false));
writeFileSync(resolve(outDir, "icon-512.png"), renderOffdueIcon(512, false));
writeFileSync(resolve(outDir, "icon-maskable-512.png"), renderOffdueIcon(512, true));
console.log("Generated icon-192.png, icon-512.png, icon-maskable-512.png");
