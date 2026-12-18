/**
 * Dependency-free Open Graph image renderer (1200x630 PNG) that runs on the edge runtime.
 * Text is drawn as a dot-matrix "meter" display, which suits the product and avoids
 * shipping fonts or WASM to the server.
 */
const W = 1200;
const H = 630;

type RGB = readonly [number, number, number];

const GLYPHS: Record<string, string> = {
  "0": "01110100011001110101110011000101110",
  "1": "00100011000010000100001000010001110",
  "2": "01110100010000100010001000100011111",
  "3": "11111000100010000010000011000101110",
  "4": "00010001100101010010111110001000010",
  "5": "11111100001111000001000011000101110",
  "6": "00110010001000011110100011000101110",
  "7": "11111000010001000100010000100001000",
  "8": "01110100011000101110100011000101110",
  "9": "01110100011000101111000010001001100",
  A: "01110100011000111111100011000110001",
  B: "11110100011000111110100011000111110",
  C: "01110100011000010000100001000101110",
  D: "11100100101000110001100011001011100",
  E: "11111100001000011110100001000011111",
  F: "11111100001000011110100001000010000",
  G: "01110100011000010111100011000101111",
  H: "10001100011000111111100011000110001",
  I: "01110001000010000100001000010001110",
  J: "00111000100001000010000101001001100",
  K: "10001100101010011000101001001010001",
  L: "10000100001000010000100001000011111",
  M: "10001110111010110101100011000110001",
  N: "10001100011100110101100111000110001",
  O: "01110100011000110001100011000101110",
  P: "11110100011000111110100001000010000",
  Q: "01110100011000110001101011001001101",
  R: "11110100011000111110101001001010001",
  S: "01111100001000001110000010000111110",
  T: "11111001000010000100001000010000100",
  U: "10001100011000110001100011000101110",
  V: "10001100011000110001100010101000100",
  W: "10001100011000110101101011010101010",
  X: "10001100010101000100010101000110001",
  Y: "10001100011000101010001000010000100",
  Z: "11111000010001000100010001000011111",
  $: "00100011111010001110001011111000100",
  ",": "00000000000000000000011000010001000",
  ".": "00000000000000000000000000110001100",
  "/": "00000000010001000100010001000000000",
  "%": "11000110010001000100010001001100011",
  "-": "00000000000000011111000000000000000",
  "+": "00000001000010011111001000010000000",
  " ": "00000000000000000000000000000000000",
};

function fillRect(px: Uint8Array, x0: number, y0: number, w: number, h: number, c: RGB): void {
  for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) {
    for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
      const i = (y * W + x) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}

function dot(px: Uint8Array, cx: number, cy: number, r: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(cx - r - 1));
  const x1 = Math.min(W - 1, Math.ceil(cx + r + 1));
  const y0 = Math.max(0, Math.floor(cy - r - 1));
  const y1 = Math.min(H - 1, Math.ceil(cy + r + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const a = Math.max(0, Math.min(1, r - d + 0.5));
      if (a <= 0) continue;
      const i = (y * W + x) * 3;
      px[i] = Math.round((px[i] ?? 0) * (1 - a) + c[0] * a);
      px[i + 1] = Math.round((px[i + 1] ?? 0) * (1 - a) + c[1] * a);
      px[i + 2] = Math.round((px[i + 2] ?? 0) * (1 - a) + c[2] * a);
    }
  }
}

/** Width in pixels of `text` at a given dot pitch. */
function textWidth(text: string, pitch: number): number {
  return text.length * 6 * pitch - pitch;
}

function drawText(
  px: Uint8Array,
  text: string,
  x: number,
  y: number,
  pitch: number,
  on: RGB,
  off?: RGB,
): void {
  const r = pitch * 0.42;
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const glyph = GLYPHS[ch] ?? GLYPHS[" "] ?? "";
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        const lit = glyph[row * 5 + col] === "1";
        if (!lit && !off) continue;
        dot(
          px,
          cx + col * pitch + pitch / 2,
          y + row * pitch + pitch / 2,
          r,
          lit ? on : (off ?? on),
        );
      }
    }
    cx += 6 * pitch;
  }
}

let crcTable: Uint32Array | undefined;
function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (const b of bytes) crc = (crcTable[(crc ^ b) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

async function encodePng(px: Uint8Array): Promise<Uint8Array> {
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const compressed = new Uint8Array(
    await new Response(
      new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate")),
    ).arrayBuffer(),
  );
  const header = new Uint8Array(13);
  const hv = new DataView(header.buffer);
  hv.setUint32(0, W);
  hv.setUint32(4, H);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: RGB
  const signature = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [
    signature,
    chunk("IHDR", header),
    chunk("IDAT", compressed),
    chunk("IEND", new Uint8Array(0)),
  ];
  const png = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    png.set(p, offset);
    offset += p.length;
  }
  return png;
}

export interface OgCard {
  /** Big figure, e.g. "$148,800/YR". */
  headline: string;
  /** Small line above the figure. */
  kicker: string;
  /** Small line below the figure. */
  detail: string;
}

const BG: RGB = [13, 17, 28];
const PANEL: RGB = [20, 26, 41];
const DIM: RGB = [34, 43, 64];
const LIME: RGB = [196, 245, 66];
const TEXT: RGB = [226, 232, 244];
const MUTED: RGB = [132, 145, 172];

export async function renderOgPng(card: OgCard): Promise<Uint8Array> {
  const px = new Uint8Array(W * H * 3);
  fillRect(px, 0, 0, W, H, BG);
  fillRect(px, 56, 150, W - 112, 300, PANEL);
  fillRect(px, 56, 150, 8, 300, LIME);

  drawText(px, "MODELMATH", 64, 60, 7, TEXT);
  const tag = "BY METERLINE";
  drawText(px, tag, W - 64 - textWidth(tag, 4), 68, 4, MUTED);

  drawText(px, card.kicker, 104, 186, 5, MUTED);
  const maxWidth = W - 208;
  const pitch = Math.max(8, Math.min(20, Math.floor((maxWidth + 20) / (card.headline.length * 6))));
  const top = 240 + Math.round((170 - pitch * 7) / 2);
  drawText(px, card.headline, 104, top, pitch, LIME, DIM);

  drawText(px, card.detail, 64, 492, 5, TEXT);
  drawText(px, "FREE - NO LOGIN - EVERY PRICE SOURCED", 64, 552, 4, MUTED);
  return encodePng(px);
}
