'use strict';
/**
 * Generates the PNG brand assets (app icons, maskable icon, social share image)
 * without any dependencies: a tiny vector rasterizer + PNG encoder.
 *
 *   npm run icons
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'public');

// ---------- PNG encoder ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Tiny vector scene ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const CYAN = hex('#00e5ff');
const GREEN = hex('#00ff88');
const VIOLET = hex('#a855f7');
const BG_TOP = hex('#0a0a1e');
const BG_BOT = hex('#1a1040');

// Distance from point to segment
function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / l2;
  t = clamp01(t);
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** A stroke: list of segments with width; color may depend on x (gradient). */
function strokes(polylines, width, colorAt) {
  const segs = [];
  for (const pl of polylines) {
    for (let i = 0; i < pl.length - 1; i++) segs.push([...pl[i], ...pl[i + 1]]);
  }
  return { segs, width, colorAt };
}

function circle(cx, cy, r, colorAt) {
  return { circle: [cx, cy, r], colorAt };
}

function shapeDist(shape, x, y) {
  if (shape.circle) {
    const [cx, cy, r] = shape.circle;
    return Math.hypot(x - cx, y - cy) - r;
  }
  let d = Infinity;
  for (const s of shape.segs) d = Math.min(d, segDist(x, y, s[0], s[1], s[2], s[3]));
  return d - shape.width / 2;
}

function render(width, height, { shapes, rounded, glow, grid }) {
  const buf = Buffer.alloc(width * height * 4);
  const radius = rounded ? Math.min(width, height) * 0.125 : 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5;
      const py = y + 0.5;

      // Rounded-rectangle alpha mask (transparent corners)
      let alpha = 1;
      if (radius > 0) {
        const qx = Math.abs(px - width / 2) - (width / 2 - radius);
        const qy = Math.abs(py - height / 2) - (height / 2 - radius);
        const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
        alpha = clamp01(0.5 - d);
        if (alpha === 0) continue;
      }

      // Background gradient with a soft vignette
      let col = mix(BG_TOP, BG_BOT, py / height);
      if (grid) {
        const g = grid;
        const gx = Math.abs(((px % g) + g) % g - g / 2);
        const gy = Math.abs(((py % g) + g) % g - g / 2);
        const line = Math.min(g / 2 - gx, g / 2 - gy);
        if (line < 1) col = mix(col, CYAN, 0.06 * (1 - line));
      }

      // Glow pass then crisp pass for every shape
      for (const shape of shapes) {
        const d = shapeDist(shape, px, py);
        const c = shape.colorAt(px, py);
        if (glow && d > 0) {
          const g = Math.exp(-d / glow) * 0.32;
          col = mix(col, c, g);
        }
        const cover = clamp01(0.5 - d);
        if (cover > 0) col = mix(col, c, cover);
      }

      const i = (y * width + x) * 4;
      buf[i] = Math.round(col[0]);
      buf[i + 1] = Math.round(col[1]);
      buf[i + 2] = Math.round(col[2]);
      buf[i + 3] = Math.round(alpha * 255);
    }
  }
  return buf;
}

// ---------- Artwork ----------
/** Runner + ground, in a 512x512 design space, mapped through (scale, ox, oy). */
function runnerShapes(scale, ox, oy) {
  const P = (x, y) => [ox + x * scale, oy + y * scale];
  const sw = 14 * scale;
  const cyan = () => CYAN;
  const body = strokes(
    [
      [P(256, 190), P(256, 290)], // torso
      [P(256, 225), P(212, 262)], // back arm
      [P(256, 225), P(306, 200)], // front arm (thrown forward)
      [P(256, 290), P(222, 352)], // back leg
      [P(256, 290), P(300, 336)], // front leg
    ],
    sw,
    cyan
  );
  const head = circle(...P(256, 158), 28 * scale, cyan);
  const scarf = strokes([[P(236, 152), P(196, 142), P(160, 150)]], 9 * scale, () => VIOLET);
  const ground = strokes([[P(76, 380), P(436, 380)]], 9 * scale, () => GREEN);
  return [ground, scarf, body, head];
}

// Minimal stroke font for the wordmark (glyph box 0..1 wide, 0..1 tall)
const GLYPHS = {
  V: [[[0, 0], [0.5, 1], [1, 0]]],
  O: [[[0.2, 0], [0.8, 0], [1, 0.2], [1, 0.8], [0.8, 1], [0.2, 1], [0, 0.8], [0, 0.2], [0.2, 0]]],
  I: [[[0.5, 0], [0.5, 1]], [[0.15, 0], [0.85, 0]], [[0.15, 1], [0.85, 1]]],
  D: [[[0, 0], [0, 1]], [[0, 0], [0.6, 0], [1, 0.25], [1, 0.75], [0.6, 1], [0, 1]]],
  R: [[[0, 1], [0, 0], [0.8, 0], [1, 0.15], [1, 0.4], [0.8, 0.55], [0, 0.55]], [[0.5, 0.55], [1, 1]]],
  U: [[[0, 0], [0, 0.8], [0.2, 1], [0.8, 1], [1, 0.8], [1, 0]]],
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.75, 0.5]]],
};

function wordmark(text, x, y, glyphH, glyphW, gap, weight, colorAt) {
  const polylines = [];
  let cx = x;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (g) {
      for (const pl of g) polylines.push(pl.map(([gx, gy]) => [cx + gx * glyphW, y + gy * glyphH]));
      cx += glyphW + gap;
    } else {
      cx += glyphW * 0.6; // space
    }
  }
  return { shape: strokes(polylines, weight, colorAt), width: cx - gap - x };
}

function write(name, w, h, opts) {
  const file = path.join(OUT, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePNG(w, h, render(w, h, opts)));
  console.log(`wrote ${path.relative(path.join(__dirname, '..'), file)} (${w}x${h})`);
}

function main() {
  // Standard rounded icons: figure fills most of the tile
  for (const size of [192, 512]) {
    const s = size / 512;
    write(`icons/icon-${size}.png`, size, size, {
      shapes: runnerShapes(s, 0, 0),
      rounded: true,
      glow: 14 * s,
    });
  }

  // Apple touch icon (iOS rounds corners itself, so full-bleed)
  write('icons/apple-touch-icon.png', 180, 180, {
    shapes: runnerShapes(180 / 512, 0, 0),
    rounded: false,
    glow: 5,
  });

  // Maskable: full bleed, art kept inside the central 80% safe zone
  const mk = 512;
  const k = 0.72;
  write('icons/icon-maskable-512.png', mk, mk, {
    shapes: runnerShapes(k, (mk * (1 - k)) / 2, (mk * (1 - k)) / 2),
    rounded: false,
    glow: 12,
  });

  // Social share image (Open Graph / Twitter): 1200x630
  const W = 1200;
  const H = 630;
  const grad = (x) => mix(CYAN, VIOLET, clamp01((x - 80) / 600));
  const line1 = wordmark('VOID', 80, 120, 120, 78, 26, 14, grad);
  const line2 = wordmark('RUNNER', 80, 290, 120, 78, 26, 14, grad);
  const underline = strokes([[[80, 460], [80 + line2.width, 460]]], 6, grad);
  const art = runnerShapes(0.85, 740, 90);
  write('og-image.png', W, H, {
    shapes: [underline, line1.shape, line2.shape, ...art],
    rounded: false,
    glow: 10,
    grid: 40,
  });}

main();
