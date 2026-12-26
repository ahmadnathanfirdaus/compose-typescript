/** Draws QR codes as pictures the way cameras deliver them: turned, tilted, blurred, light on dark. Without a canvas, so tests can run anywhere. */
export interface TestPicture {
  width: number;
  height: number;
  data: Uint8ClampedArray<ArrayBuffer>;
}
export interface CodePlace {
  modules: boolean[][];
  /** Middle of the code. Default: the middle of the picture. */
  x?: number;
  y?: number;
  /** Width of one module in px. */
  scale: number;
  degrees?: number;
  /** 0 to 1: how much smaller the far side is, as when the phone is held at an angle. */
  tilt?: number;
  /** Light modules on a dark ground. */
  isInverted?: boolean;
  dark?: number;
  light?: number;
}
export interface PictureOptions {
  width: number;
  height: number;
  ground?: number;
  /** Radius of a box blur in px, applied twice. */
  blur?: number;
  /** How far single pixels may be off, 0 to 255. Always the same for the same picture. */
  noise?: number;
}
const QUIET = 4;
const SAMPLES = [0.125, 0.375, 0.625, 0.875];

/** The brightness of the code at a place around its middle, or null outside of it. */
const readerOf = ({ modules, scale, degrees = 0, tilt = 0, isInverted, dark = 20, light = 235 }: CodePlace) => {
  const size = modules.length;
  const half = size / 2 + QUIET;
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  return (dx: number, dy: number): number | null => {
    const [across, down] = [(dx * cos + dy * sin) / scale, (-dx * sin + dy * cos) / scale];
    const depth = 1 + (tilt * down) / half;
    const [u, v] = [across / depth, down / depth];
    if (Math.abs(u) > half || Math.abs(v) > half) return null;
    const isDark = modules[Math.floor(v + size / 2)]?.[Math.floor(u + size / 2)] ?? false;
    return isDark !== Boolean(isInverted) ? dark : light;
  };
};

const blurOnce = (values: Float32Array, width: number, height: number, radius: number): Float32Array => {
  const pass = (from: Float32Array, step: number, length: number, lines: number, lineStep: number) => {
    const to = new Float32Array(from.length);
    for (let line = 0; line < lines; line++) {
      for (let i = 0; i < length; i++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += from[line * lineStep + Math.min(length - 1, Math.max(0, i + k)) * step];
        to[line * lineStep + i * step] = sum / (2 * radius + 1);
      }
    }
    return to;
  };
  return pass(pass(values, 1, width, height, width), width, height, width, 1);
};

export const drawPicture = (codes: CodePlace[], { width, height, ground = 180, blur = 0, noise = 0 }: PictureOptions): TestPicture => {
  let values = new Float32Array(width * height).fill(ground);
  for (const code of codes) {
    const read = readerOf(code);
    const [cx, cy] = [code.x ?? width / 2, code.y ?? height / 2];
    const reach = (code.modules.length / 2 + QUIET) * code.scale * 1.5 * (1 + (code.tilt ?? 0));
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(height, cy + reach); y++) {
      for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(width, cx + reach); x++) {
        let sum = 0;
        for (const sy of SAMPLES) for (const sx of SAMPLES) sum += read(x + sx - cx, y + sy - cy) ?? ground;
        values[y * width + x] = sum / SAMPLES.length ** 2;
      }
    }
  }
  if (blur) values = blurOnce(blurOnce(values, width, height, blur), width, height, blur) as typeof values;
  const data = new Uint8ClampedArray(width * height * 4);
  let seed = 1;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    const value = values[i] + (noise ? ((seed >> 8) % (2 * noise + 1)) - noise : 0);
    data.set([value, value, value, 255], i * 4);
  }
  return { width, height, data };
};
