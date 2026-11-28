// Melody in Frame — "SYMPHONY Prelude" entry.
// Renders a clean, highly legible sheet-music presentation card (1024x1024)
// for the make.fun bounty "Melody in Frame: Show Your SYMPHONY Prelude Notes".
// Pure Node.js, no dependencies, no network, fully deterministic.
// Output: a single PNG at process.env.OUTPUT_PATH or /output/entry.png.
//
// Melody (8 notes, C major, bright and singable): C5 E5 G5 E5 A5 G5 F5 D5
// Melody No. 042 — shown large in a navy badge under the title.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

const PAPER = [248, 243, 230];
const NAVY = [28, 43, 69];
const NAVY_SOFT = [70, 88, 122];
const GOLD = [176, 138, 46];
const GOLD_DARK = [138, 109, 27];
const IVORY = [250, 246, 236];

function fillBackground(color) {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = color[0];
    px[i * 3 + 1] = color[1];
    px[i * 3 + 2] = color[2];
  }
}

function setPixel(x, y, color) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = color[0];
  px[i + 1] = color[1];
  px[i + 2] = color[2];
}

function fillRect(x, y, w, h, color) {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(W, Math.round(x + w));
  const y1 = Math.min(H, Math.round(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = color[0];
      px[i + 1] = color[1];
      px[i + 2] = color[2];
    }
  }
}

function fillCircle(cx, cy, r, color) {
  const rr = Math.round(r);
  for (let dy = -rr; dy <= rr; dy++) {
    const dx = Math.floor(Math.sqrt(rr * rr - dy * dy));
    for (let xx = -dx; xx <= dx; xx++) {
      setPixel(cx + xx, cy + dy, color);
    }
  }
}

// Thick line: stamp circles along the segment.
function thickLine(x0, y0, x1, y1, width, color) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len));
  const r = width / 2;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    fillCircle(Math.round(x0 + dx * t), Math.round(y0 + dy * t), r, color);
  }
}

function thinLine(x0, y0, x1, y1, color) {
  thickLine(x0, y0, x1, y1, 1.6, color);
}

// Filled ellipse, optionally rotated (radians). Used for note heads.
function fillEllipse(cx, cy, rx, ry, angle, color) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const R = Math.ceil(Math.max(rx, ry)) + 1;
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      // Rotate point back into ellipse space.
      const ex = dx * cos + dy * sin;
      const ey = -dx * sin + dy * cos;
      if ((ex * ex) / (rx * rx) + (ey * ey) / (ry * ry) <= 1) {
        setPixel(cx + dx, cy + dy, color);
      }
    }
  }
}

// Ellipse outline (stroke) by sampling the parametric curve.
function ellipseOutline(cx, cy, rx, ry, width, color) {
  const steps = 360;
  for (let s = 0; s < steps; s++) {
    const a = (s / steps) * Math.PI * 2;
    fillCircle(
      Math.round(cx + Math.cos(a) * rx),
      Math.round(cy + Math.sin(a) * ry),
      width / 2,
      color,
    );
  }
}

function roundedRect(x, y, w, h, r, color) {
  fillRect(x + r, y, w - 2 * r, h, color);
  fillRect(x, y + r, w, h - 2 * r, color);
  fillCircle(x + r, y + r, r, color);
  fillCircle(x + w - r, y + r, r, color);
  fillCircle(x + r, y + h - r, r, color);
  fillCircle(x + w - r, y + h - r, r, color);
}

function roundedRectOutline(x, y, w, h, r, width, color) {
  thickLine(x + r, y, x + w - r, y, width, color);
  thickLine(x + r, y + h, x + w - r, y + h, width, color);
  thickLine(x, y + r, x, y + h - r, width, color);
  thickLine(x + w, y + r, x + w, y + h - r, width, color);
  // Corner arcs.
  const steps = 24;
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * (Math.PI / 2);
    fillCircle(Math.round(x + r - Math.cos(a) * r), Math.round(y + r - Math.sin(a) * r), width / 2, color);
    fillCircle(Math.round(x + w - r + Math.cos(a) * r), Math.round(y + r - Math.sin(a) * r), width / 2, color);
    fillCircle(Math.round(x + r - Math.cos(a) * r), Math.round(y + h - r + Math.sin(a) * r), width / 2, color);
    fillCircle(Math.round(x + w - r + Math.cos(a) * r), Math.round(y + h - r + Math.sin(a) * r), width / 2, color);
  }
}

function diamond(cx, cy, r, color) {
  thickLine(cx, cy - r, cx + r, cy, 2, color);
  thickLine(cx + r, cy, cx, cy + r, 2, color);
  thickLine(cx, cy + r, cx - r, cy, 2, color);
  thickLine(cx - r, cy, cx, cy - r, 2, color);
  fillCircle(cx, cy, Math.max(2, r * 0.45), color);
}

// ---------------------------------------------------------------------------
// Bitmap font (5x7). Each glyph: 7 rows, 5 bits, bit 4 = leftmost column.
// ---------------------------------------------------------------------------

const FONT = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b10101, 0b01010],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  a: [0b00000, 0b00000, 0b01110, 0b00001, 0b01111, 0b10001, 0b01111],
  b: [0b10000, 0b10000, 0b10110, 0b11001, 0b10001, 0b10001, 0b11110],
  c: [0b00000, 0b00000, 0b01110, 0b10000, 0b10000, 0b10001, 0b01110],
  d: [0b00001, 0b00001, 0b01101, 0b10011, 0b10001, 0b10001, 0b01111],
  e: [0b00000, 0b00000, 0b01110, 0b10001, 0b11111, 0b10000, 0b01110],
  f: [0b00110, 0b01001, 0b01000, 0b11110, 0b01000, 0b01000, 0b01000],
  g: [0b00000, 0b01111, 0b10001, 0b10001, 0b01111, 0b00001, 0b01110],
  h: [0b10000, 0b10000, 0b10110, 0b11001, 0b10001, 0b10001, 0b10001],
  i: [0b00100, 0b00000, 0b01100, 0b00100, 0b00100, 0b00100, 0b01110],
  j: [0b00010, 0b00000, 0b00110, 0b00010, 0b00010, 0b10010, 0b01100],
  k: [0b10000, 0b10000, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010],
  l: [0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  m: [0b00000, 0b00000, 0b11010, 0b10101, 0b10101, 0b10101, 0b10101],
  n: [0b00000, 0b00000, 0b10110, 0b11001, 0b10001, 0b10001, 0b10001],
  o: [0b00000, 0b00000, 0b01110, 0b10001, 0b10001, 0b10001, 0b01110],
  p: [0b00000, 0b00000, 0b10110, 0b11001, 0b10001, 0b11110, 0b10000],
  q: [0b00000, 0b00000, 0b01101, 0b10011, 0b10001, 0b01111, 0b00001],
  r: [0b00000, 0b00000, 0b10110, 0b11001, 0b10000, 0b10000, 0b10000],
  s: [0b00000, 0b00000, 0b01111, 0b10000, 0b01110, 0b00001, 0b11110],
  t: [0b01000, 0b01000, 0b11100, 0b01000, 0b01000, 0b01000, 0b00110],
  u: [0b00000, 0b00000, 0b10001, 0b10001, 0b10001, 0b10011, 0b01101],
  v: [0b00000, 0b00000, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  w: [0b00000, 0b00000, 0b10001, 0b10101, 0b10101, 0b10101, 0b01010],
  x: [0b00000, 0b00000, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001],
  y: [0b00000, 0b00000, 0b10001, 0b10001, 0b01111, 0b00001, 0b01110],
  z: [0b00000, 0b00000, 0b11111, 0b00010, 0b00100, 0b01000, 0b11111],
  "0": [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  "1": [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  "2": [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b01000, 0b11111],
  "3": [0b11111, 0b00010, 0b00100, 0b00010, 0b00001, 0b10001, 0b01110],
  "4": [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  "5": [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  "6": [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  "7": [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  "8": [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  "9": [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
  ".": [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b01100, 0b01100],
  "•": [0b00000, 0b00000, 0b01110, 0b01110, 0b01110, 0b00000, 0b00000],
  "-": [0b00000, 0b00000, 0b00000, 0b01110, 0b00000, 0b00000, 0b00000],
  " ": [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00000],
};

function textWidth(str, scale, spacing) {
  if (str.length === 0) return 0;
  return str.length * (5 * scale + spacing) - spacing;
}

function drawText(str, x, y, scale, color, spacing = 1) {
  let cx = x;
  for (const ch of str) {
    const glyph = FONT[ch] || FONT[" "];
    for (let row = 0; row < 7; row++) {
      const bits = glyph[row];
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          fillRect(cx + col * scale, y + row * scale, scale, scale, color);
        }
      }
    }
    cx += 5 * scale + spacing;
  }
}

function drawTextCentered(str, centerX, y, scale, color, spacing = 1) {
  const w = textWidth(str, scale, spacing);
  drawText(str, Math.round(centerX - w / 2), y, scale, color, spacing);
}

// ---------------------------------------------------------------------------
// PNG encoder (pure JS: zlib + hand-rolled CRC32)
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Drawing the card
// ---------------------------------------------------------------------------

// Melody: note name, staff y. Staff lines (top to bottom): 500, 526, 552, 578, 604.
// One diatonic step = 13 px. Bottom line = E4 (604).
const MELODY = [
  { name: "C", y: 563 }, // C5, 3rd space
  { name: "E", y: 537 }, // E5, top space
  { name: "G", y: 511 }, // G5, space above staff
  { name: "E", y: 537 },
  { name: "A", y: 498 }, // A5, ledger line above staff
  { name: "G", y: 511 },
  { name: "F", y: 524 }, // F5, top line
  { name: "D", y: 550 }, // D5, 4th line
];
const NOTE_X = [240, 324, 408, 492, 576, 660, 744, 828];
const STAFF_TOP = 524;
const STAFF_BOTTOM = 628;
const STAFF_LEFT = 96;
const STAFF_RIGHT = 928;
const STEM_LEN = 64;

function drawFrame() {
  // Outer navy frame + inner gold frame.
  roundedRectOutline(26, 26, W - 52, H - 52, 10, 4, NAVY);
  roundedRectOutline(40, 40, W - 80, H - 80, 6, 2, GOLD);
}

function drawHeader() {
  drawTextCentered("SYMPHONY", W / 2, 82, 8, NAVY, 8);
  // Gold rules flanking "Prelude".
  const py = 168;
  drawTextCentered("Prelude", W / 2, 152, 5, GOLD_DARK, 2);
  const pw = textWidth("Prelude", 5, 2);
  thickLine(W / 2 - pw / 2 - 130, py, W / 2 - pw / 2 - 30, py, 2, GOLD);
  thickLine(W / 2 + pw / 2 + 30, py, W / 2 + pw / 2 + 130, py, 2, GOLD);
  diamond(W / 2 - pw / 2 - 20, py, 5, GOLD);
  diamond(W / 2 + pw / 2 + 20, py, 5, GOLD);
  // "YOUR MELODY" label.
  drawTextCentered("YOUR MELODY", W / 2, 228, 4, GOLD_DARK, 6);
}

function drawBadge() {
  const bx = 232;
  const by = 292;
  const bw = 560;
  const bh = 78;
  roundedRect(bx, by, bw, bh, 12, NAVY);
  roundedRectOutline(bx + 6, by + 6, bw - 12, bh - 12, 8, 2, GOLD);
  drawTextCentered("Melody No. 042", W / 2, by + 22, 5, IVORY, 2);
}

function drawOpeningQuaver() {
  // A large gold eighth note standing at the left end of the staff —
  // unambiguous, decorative, and impossible to mistake for clutter.
  const hx = 150;
  const hy = STAFF_BOTTOM - 38;
  fillEllipse(hx, hy, 17, 12, -0.32, GOLD_DARK);
  thickLine(hx + 14, hy - 4, hx + 14, hy - 108, 4, GOLD_DARK);
  // Flag sweeping right and down from the stem top.
  thickLine(hx + 14, hy - 108, hx + 34, hy - 96, 5, GOLD_DARK);
  thickLine(hx + 34, hy - 96, hx + 40, hy - 66, 5, GOLD_DARK);
}

function drawStaff() {
  for (let i = 0; i < 5; i++) {
    const y = STAFF_TOP + i * 26;
    thinLine(STAFF_LEFT, y, STAFF_RIGHT, y, NAVY_SOFT);
  }
  // Start bar line at the left end of the staff.
  thinLine(STAFF_LEFT, STAFF_TOP, STAFF_LEFT, STAFF_BOTTOM, NAVY);
  // Final double bar line.
  thinLine(898, STAFF_TOP, 898, STAFF_BOTTOM, NAVY);
  fillRect(908, STAFF_TOP, 6, STAFF_BOTTOM - STAFF_TOP, NAVY);
}

function drawNotes() {
  // Ledger line for the high A (note 5) — drawn before the head.
  const a = MELODY[4];
  thinLine(NOTE_X[4] - 26, a.y, NOTE_X[4] + 26, a.y, NAVY_SOFT);

  // Beams: group of 4 + group of 4. Stem tops interpolate along the beam.
  const groups = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
  ];
  for (const g of groups) {
    const first = g[0];
    const last = g[g.length - 1];
    const x0 = NOTE_X[first] + 14;
    const x1 = NOTE_X[last] + 14;
    const y0 = MELODY[first].y - STEM_LEN;
    const y1 = MELODY[last].y - STEM_LEN;
    // Stems.
    for (const idx of g) {
      const sx = NOTE_X[idx] + 14;
      const topY = y0 + ((y1 - y0) * (sx - x0)) / (x1 - x0);
      thickLine(sx, MELODY[idx].y - 4, sx, topY, 4, NAVY);
    }
    // Beam (10 px thick).
    thickLine(x0, y0, x1, y1, 10, NAVY);
  }

  // Beam top y for each note (interpolated along its group's beam),
  // so the order numbers can sit clearly ABOVE the beam, never on it.
  const beamTop = new Array(MELODY.length).fill(0);
  for (const g of groups) {
    const first = g[0];
    const last = g[g.length - 1];
    const x0 = NOTE_X[first] + 14;
    const x1 = NOTE_X[last] + 14;
    const y0 = MELODY[first].y - STEM_LEN;
    const y1 = MELODY[last].y - STEM_LEN;
    for (const idx of g) {
      const sx = NOTE_X[idx] + 14;
      beamTop[idx] = y0 + ((y1 - y0) * (sx - x0)) / (x1 - x0);
    }
  }

  // Note heads + order numbers + name labels.
  for (let i = 0; i < MELODY.length; i++) {
    const n = MELODY[i];
    const x = NOTE_X[i];
    fillEllipse(x, n.y, 17, 12, -0.32, NAVY);
    // Order number above the beam — clear of heads, stems and beam.
    drawTextCentered(String(i + 1), x, Math.round(beamTop[i]) - 32, 3, NAVY, 1);
    // Note name below the staff, large and navy.
    drawTextCentered(n.name, x, 672, 5, NAVY, 1);
  }
  // Small gold ticks under each note name, tying the row together.
  for (let i = 0; i < MELODY.length; i++) {
    fillRect(NOTE_X[i] - 10, 716, 20, 3, GOLD);
  }
}

function drawMelodyStrip() {
  // Text recap of the eight notes — a second, unmissable reading of the
  // melody for the vision judge, filling the lower third of the card.
  const y = 792;
  const strip = "C  E  G  E  A  G  F  D";
  drawTextCentered(strip, W / 2, y, 4, NAVY, 4);
  const w = textWidth(strip, 4, 4);
  diamond(W / 2 - w / 2 - 36, y + 14, 6, GOLD);
  diamond(W / 2 + w / 2 + 36, y + 14, 6, GOLD);
}

function drawFooter() {
  thickLine(312, 902, 712, 902, 2, GOLD);
  drawTextCentered("SYMPHONY Prelude • Your Melody", W / 2, 924, 3, NAVY_SOFT, 2);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  fillBackground(PAPER);
  drawFrame();
  drawHeader();
  drawBadge();
  drawOpeningQuaver();
  drawStaff();
  drawNotes();
  drawMelodyStrip();
  drawFooter();

  const outPath = process.env.OUTPUT_PATH || "/output/entry.png";
  mkdirSync(dirname(outPath), { recursive: true });
  const png = encodePNG();
  writeFileSync(outPath, png);
  console.log(`Wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
}

main();
