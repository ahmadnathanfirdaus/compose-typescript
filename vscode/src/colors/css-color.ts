/** Works out CSS colors the way browsers do, because the colors of a theme are often made of each other. */

/** In sRGB. Every part goes from 0 to 1. */
export interface Rgba {
  red: number;
  green: number;
  blue: number;
  alpha: number;
}
export type Mode = "light" | "dark";
/** Gives the value of a CSS variable, such as `--ui-colors-primary`. */
export type Variables = (name: string) => string | undefined;

type Triple = [number, number, number];

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const toLinear = (v: number): number => (Math.abs(v) <= 0.04045 ? v / 12.92 : Math.sign(v) * ((Math.abs(v) + 0.055) / 1.055) ** 2.4);
const fromLinear = (v: number): number => (Math.abs(v) <= 0.0031308 ? v * 12.92 : Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055));
const times = (m: Triple[], [x, y, z]: Triple): Triple => m.map(([a, b, c]) => a * x + b * y + c * z) as Triple;

// The matrices of CSS Color 4.
const RGB_TO_XYZ: Triple[] = [[0.4123907993, 0.3575843394, 0.1804807884], [0.2126390059, 0.7151686788, 0.0721923154], [0.0193308187, 0.1191947798, 0.9505321522]];
const XYZ_TO_RGB: Triple[] = [[3.2409699419, -1.5373831776, -0.4986107603], [-0.9692436363, 1.8759675015, 0.0415550574], [0.0556300797, -0.2039769589, 1.0569715142]];
const XYZ_TO_LMS: Triple[] = [[0.819022438, 0.3619062601, -0.1288737815], [0.0329836539, 0.9292868616, 0.0361446664], [0.0481771894, 0.2642395317, 0.6335478285]];
const LMS_TO_LAB: Triple[] = [[0.2104542683, 0.793617775, -0.0040720430], [1.9779985324, -2.428592242, 0.4505937096], [0.0259040425, 0.7827717125, -0.808675755]];
const LAB_TO_LMS: Triple[] = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]];
const LMS_TO_XYZ: Triple[] = [[1.2268798758, -0.5578149944, 0.2813910456], [-0.0405757452, 1.1122868032, -0.0717110581], [-0.0763729367, -0.4214933324, 1.5869240198]];

const toXyz = ({ red, green, blue }: Rgba): Triple => times(RGB_TO_XYZ, [toLinear(red), toLinear(green), toLinear(blue)]);
const fromXyz = (xyz: Triple, alpha: number): Rgba => {
  const [red, green, blue] = times(XYZ_TO_RGB, xyz).map(fromLinear);
  return { red, green, blue, alpha };
};
const toLab = (color: Rgba): Triple => times(LMS_TO_LAB, times(XYZ_TO_LMS, toXyz(color)).map(Math.cbrt) as Triple);
const fromLab = (lab: Triple, alpha: number): Rgba => fromXyz(times(LMS_TO_XYZ, times(LAB_TO_LMS, lab).map((v) => v ** 3) as Triple), alpha);
const toLch = (color: Rgba): Triple => {
  const [l, a, b] = toLab(color);
  return [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
};
const fromLch = ([l, c, h]: Triple, alpha: number): Rgba => fromLab([l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)], alpha);
const fromHsl = ([h, s, l]: Triple, alpha: number): Rgba => {
  const part = (n: number): number => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return { red: part(0), green: part(8), blue: part(4), alpha };
};

/** Splits at spaces and commas, but not inside of brackets. A slash is a part of its own. */
const partsOf = (text: string): string[] => {
  const parts: string[] = [];
  let part = "";
  let depth = 0;
  for (const char of text) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (depth || !/[\s,/]/.test(char)) part += char;
    else {
      if (part) parts.push(part);
      part = "";
      if (char === "/") parts.push("/");
    }
  }
  return part ? [...parts, part] : parts;
};
/** Splits at commas only. */
const argumentsOf = (text: string): string[] => {
  const found = [""];
  let depth = 0;
  for (const char of text) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && !depth) found.push("");
    else found[found.length - 1] += char;
  }
  return found.map((each) => each.trim());
};
const functionIn = (text: string): { name: string; inside: string } | null => {
  const found = /^([a-z-]+)\(([\s\S]*)\)$/i.exec(text);
  return found && { name: found[1].toLowerCase(), inside: found[2] };
};

/** calc(), min(), max(), and clamp(), with names such as `l`. Percentages count as parts of `whole`. */
const calculate = (text: string, names: Record<string, number>, whole: number): number => {
  let at = 0;
  const skip = (): void => { while (/\s/.test(text[at] ?? "")) at++; };
  const list = (): number[] => {
    const values = [sum()];
    for (skip(); text[at] === ","; skip()) {
      at++;
      values.push(sum());
    }
    at++; // the closing bracket
    return values;
  };
  const single = (): number => {
    skip();
    if (text[at] === "(") {
      at++;
      return list()[0];
    }
    const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(%|deg|turn|rad)?/i.exec(text.slice(at));
    if (number) {
      at += number[0].length;
      const unit = number[1]?.toLowerCase();
      return Number.parseFloat(number[0]) * (unit === "%" ? whole / 100 : unit === "turn" ? 360 : unit === "rad" ? 180 / Math.PI : 1);
    }
    const word = /^-?[a-z][\w-]*/i.exec(text.slice(at))?.[0];
    if (!word) return Number.NaN;
    at += word.length;
    if (text[at] !== "(") return word === "none" ? 0 : (names[word] ?? Number.NaN);
    at++;
    const values = list();
    switch (word) {
      case "calc": return values[0];
      case "min": return Math.min(...values);
      case "max": return Math.max(...values);
      case "clamp": return Math.max(values[0], Math.min(values[1], values[2]));
      default: return Number.NaN;
    }
  };
  const product = (): number => {
    let value = single();
    for (skip(); text[at] === "*" || text[at] === "/"; skip()) value = text[at++] === "*" ? value * single() : value / single();
    return value;
  };
  const sum = (): number => {
    let value = product();
    for (skip(); text[at] === "+" || text[at] === "-"; skip()) value = text[at++] === "+" ? value + product() : value - product();
    return value;
  };
  return sum();
};

/** How each notation is read: its letters, what 100% stands for, and the way to and from sRGB. */
interface Space {
  names: [string, string, string];
  whole: Triple;
  from: (parts: Triple, alpha: number) => Rgba;
  to?: (color: Rgba) => Triple;
}
const RGB: Space = {
  names: ["r", "g", "b"], whole: [255, 255, 255],
  from: ([r, g, b], alpha) => ({ red: r / 255, green: g / 255, blue: b / 255, alpha }), to: ({ red, green, blue }) => [red * 255, green * 255, blue * 255],
};
const SRGB: Space = { names: ["r", "g", "b"], whole: [1, 1, 1], from: ([red, green, blue], alpha) => ({ red, green, blue, alpha }), to: ({ red, green, blue }) => [red, green, blue] };
const XYZ: Space = { names: ["x", "y", "z"], whole: [1, 1, 1], from: fromXyz, to: toXyz };
const HSL: Space = { names: ["h", "s", "l"], whole: [360, 1, 1], from: ([h, s, l], alpha) => fromHsl([h, s > 1 ? s / 100 : s, l > 1 ? l / 100 : l], alpha) };
const SPACES: Record<string, Space> = {
  rgb: RGB, rgba: RGB, hsl: HSL, hsla: HSL,
  oklab: { names: ["l", "a", "b"], whole: [1, 0.4, 0.4], from: fromLab, to: toLab },
  oklch: { names: ["l", "c", "h"], whole: [1, 0.4, 360], from: fromLch, to: toLch },
};
const IN_COLOR: Record<string, Space> = { srgb: SRGB, xyz: XYZ, "xyz-d65": XYZ };

const NAMED: Record<string, string> = {
  transparent: "#0000", black: "#000", white: "#fff", red: "#f00", green: "#008000", blue: "#00f", yellow: "#ff0", orange: "#ffa500", purple: "#800080", pink: "#ffc0cb",
  gray: "#808080", grey: "#808080", silver: "#c0c0c0", maroon: "#800000", olive: "#808000", lime: "#0f0", aqua: "#0ff", cyan: "#0ff", teal: "#008080", navy: "#000080",
  fuchsia: "#f0f", magenta: "#f0f", brown: "#a52a2a", gold: "#ffd700", coral: "#ff7f50", crimson: "#dc143c", indigo: "#4b0082", violet: "#ee82ee", tomato: "#ff6347",
  salmon: "#fa8072", khaki: "#f0e68c", lavender: "#e6e6fa", beige: "#f5f5dc", ivory: "#fffff0", turquoise: "#40e0d0", rebeccapurple: "#639",
};
export const isNamedColor = (text: string): boolean => Object.hasOwn(NAMED, text);

const fromHex = (text: string): Rgba | null => {
  if (!/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(text)) return null;
  const digits = text.length < 6 ? [...text.slice(1)].map((d) => d + d) : text.slice(1).match(/../g)!;
  const [red, green, blue, alpha = 1] = digits.map((d) => Number.parseInt(d, 16) / 255);
  return { red, green, blue, alpha };
};

const mixIn = (inside: string, resolve: (text: string) => Rgba | null): Rgba | null => {
  const [how, first, second] = argumentsOf(inside);
  const space = /^in\s+(\S+)$/.exec(how)?.[1] ?? "";
  const { from, to } = SPACES[space] ?? IN_COLOR[space] ?? {};
  // Around the circle of hues there are several ways, and none of the framework's colors need them.
  if (!from || !to || space === "oklch" || !second) return null;
  const read = (text: string): { color: Rgba | null; share?: number } => {
    const parts = partsOf(text);
    const share = parts.find((part) => /^[\d.]+%$/.test(part));
    return { color: resolve(parts.filter((part) => part !== share).join(" ")), ...(share && { share: Number.parseFloat(share) / 100 }) };
  };
  const [a, b] = [read(first), read(second)];
  if (!a.color || !b.color) return null;
  const p = a.share ?? (b.share === undefined ? 0.5 : 1 - b.share);
  const q = b.share ?? 1 - p;
  if (!(p + q > 0)) return null;
  const [x, y] = [p / (p + q), q / (p + q)];
  const alpha = a.color.alpha * x + b.color.alpha * y;
  const [m, n] = [to(a.color), to(b.color)];
  const parts = m.map((v, i) => (alpha ? (v * a.color!.alpha * x + n[i] * b.color!.alpha * y) / alpha : 0)) as Triple;
  return from(parts, alpha * Math.min(1, p + q));
};

const evaluate = (text: string, mode: Mode, variables: Variables, depth: number): Rgba | null => {
  text = text.trim();
  if (depth > 20) return null; // variables that are made of each other
  const resolve = (each: string): Rgba | null => evaluate(each, mode, variables, depth + 1);
  if (text.startsWith("#")) return fromHex(text);
  if (isNamedColor(text.toLowerCase())) return fromHex(NAMED[text.toLowerCase()]);
  const call = functionIn(text);
  if (!call) return null;
  const { name, inside } = call;
  if (name === "var") {
    const [variable, otherwise] = argumentsOf(inside);
    const value = variables(variable) ?? otherwise;
    return value === undefined ? null : resolve(value);
  }
  if (name === "light-dark") return resolve(argumentsOf(inside)[mode === "light" ? 0 : 1] ?? "");
  if (name === "color-mix") return mixIn(inside, resolve);

  const parts = partsOf(inside);
  let base: Rgba | null = null;
  if (parts[0] === "from") {
    base = resolve(parts[1] ?? "");
    if (!base) return null;
    parts.splice(0, 2);
  }
  const space = name === "color" ? IN_COLOR[parts.shift() ?? ""] : SPACES[name];
  if (!space || (base && !space.to)) return null;
  const given = base && space.to!(base);
  const names = given ? { ...Object.fromEntries(space.names.map((each, i) => [each, given[i]])), alpha: base!.alpha } : {};
  const slash = parts.indexOf("/");
  const values = (slash < 0 ? parts : parts.slice(0, slash));
  const alphaText = slash < 0 ? values[3] : parts[slash + 1];
  if (values.length < 3) return null;
  const numbers = values.slice(0, 3).map((value, i) => calculate(value, names, space.whole[i])) as Triple;
  const alpha = alphaText === undefined ? (base?.alpha ?? 1) : calculate(alphaText, names, 1);
  return [...numbers, alpha].some(Number.isNaN) ? null : space.from(numbers, alpha);
};

/** The color that a browser would show for this text, or null when that is not known. */
export const colorOf = (text: string, mode: Mode = "light", variables: Variables = () => undefined): Rgba | null => {
  const color = evaluate(text, mode, variables, 0);
  return color && { red: clamp(color.red), green: clamp(color.green), blue: clamp(color.blue), alpha: clamp(color.alpha) };
};

const byte = (value: number): number => Math.round(clamp(value) * 255);
const hexOf = (value: number): string => byte(value).toString(16).padStart(2, "0");
export const toHex = ({ red, green, blue, alpha }: Rgba): string => `#${[red, green, blue, ...(alpha < 1 ? [alpha] : [])].map(hexOf).join("")}`;
export const toRgb = ({ red, green, blue, alpha }: Rgba): string =>
  `rgb(${byte(red)} ${byte(green)} ${byte(blue)}${alpha < 1 ? ` / ${Number(alpha.toFixed(2))}` : ""})`;
export const toOklch = (color: Rgba): string => {
  const [l, c, h] = toLch(color);
  const isGray = c < 0.0005;
  return `oklch(${Number(l.toFixed(3))} ${isGray ? 0 : Number(c.toFixed(3))} ${isGray ? 0 : Number(h.toFixed(1))}${color.alpha < 1 ? ` / ${Number(color.alpha.toFixed(2))}` : ""})`;
};
