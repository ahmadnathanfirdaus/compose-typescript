/** Works out the colors of a theme the way browsers do, as far as the design systems use them. Compared with Chromium and WebKit by hand. */

/** Red, green, and blue as light, 0 to 1. Values outside cannot be shown and are cut off at the end. */
export type Rgb = readonly [number, number, number];

const toLight = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const cut = (rgb: Rgb): Rgb => rgb.map((v) => Math.min(1, Math.max(0, v))) as unknown as Rgb;
const times = (m: number[][], v: readonly number[]): Rgb => m.map((row) => row.reduce((sum, x, i) => sum + x * v[i], 0)) as unknown as Rgb;

const RGB_TO_LMS = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
const LMS_TO_LAB = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]];
const LAB_TO_LMS = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]];
const LMS_TO_RGB = [[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]];
const RGB_TO_XYZ = [[0.4123907993, 0.3575843394, 0.1804807884], [0.2126390059, 0.7151686788, 0.0721923154], [0.0193308187, 0.1191947798, 0.9505321522]];
const XYZ_TO_RGB = [[3.2409699419, -1.5373831776, -0.4986107603], [-0.9692436363, 1.8759675015, 0.0415550574], [0.0556300797, -0.2039769589, 1.0569715142]];
const toLab = (rgb: Rgb): Rgb => times(LMS_TO_LAB, times(RGB_TO_LMS, rgb).map(Math.cbrt));
const fromLab = (lab: Rgb): Rgb => times(LMS_TO_RGB, times(LAB_TO_LMS, lab).map((v) => v ** 3));

const NAMES: Record<string, string> = {
  red: "#ff0000", lime: "#00ff00", blue: "#0000ff", teal: "#008080", gold: "#ffd700", crimson: "#dc143c", indigo: "#4b0082", hotpink: "#ff69b4",
  chocolate: "#d2691e", olive: "#808000", navy: "#000080", maroon: "#800000", coral: "#ff7f50", khaki: "#f0e68c", lavender: "#e6e6fa", slategray: "#708090",
};
const hex = (text: string): Rgb => {
  const digits = text.length < 6 ? [...text.slice(1)].map((c) => c + c) : text.slice(1).match(/../g)!;
  return digits.map((d) => toLight(parseInt(d, 16) / 255)) as unknown as Rgb;
};

/** Splits at commas or spaces that are not inside of parentheses. */
const split = (text: string, at: string): string[] => {
  const parts = [""];
  let depth = 0;
  for (const c of text.trim()) {
    if (c === "(") depth++;
    if (c === ")") depth--;
    if (!depth && c === at) parts.push("");
    else parts[parts.length - 1] += c;
  }
  return parts.map((p) => p.trim()).filter(Boolean);
};
const math = (text: string, channels: Record<string, number>): number => {
  const js = text.replace(/\b[a-z]+\b/g, (name) => ({ calc: "", min: "Math.min", max: "Math.max", clamp: "clamp" })[name] ?? `(${channels[name]})`);
  return Function("clamp", `return ${js}`)((low: number, v: number, high: number) => Math.max(low, Math.min(v, high))) as number;
};

const toCode = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** The way that screens lay a color over another one. */
const blended = (above: Rgb, alpha: number, below: Rgb): Rgb => cut(above).map((v, i) => toLight(toCode(v) * alpha + toCode(cut(below)[i]) * (1 - alpha))) as unknown as Rgb;
/** A color with everything that it lets through: "rgb(0 0 0/.6)", or one that is mixed with "transparent". */
export const overlaid = (css: string, side: 0 | 1, below: Rgb): Rgb => {
  const text = css.trim();
  const [, name, inside] = /^([\w-]+)\((.*)\)$/s.exec(text) ?? [];
  if (name === "light-dark") return overlaid(split(inside, ",")[side], side, below);
  const black = /^rgb\((0 0 0|255 255 255)\/([\d.]+)(%?)\)$/.exec(text);
  if (black) return blended(black[1] === "0 0 0" ? [0, 0, 0] : [1, 1, 1], Number(black[2]) / (black[3] ? 100 : 1), below);
  if (name === "color-mix" && inside.endsWith("transparent")) {
    const [color, percent] = split(split(inside, ",")[1], " ");
    return blended(colorOf(color, side), parseFloat(percent) / 100, below);
  }
  return colorOf(text, side);
};
export const luminance = (rgb: Rgb): number => times(RGB_TO_XYZ, cut(rgb))[1];
/** A value of a theme with everything that it is made from. */
export const written = (css: string, variables: ReadonlyMap<string, string>): string => css.replace(/var\((--[\w-]+)\)/g, (_, inner: string) => written(variables.get(inner)!, variables));

/** The color as light. One that lets something through has to be put on what is below it first, see overlaid(). */
export const colorOf = (css: string, side: 0 | 1): Rgb => {
  const text = css.trim();
  if (text.startsWith("#")) return hex(text);
  if (NAMES[text]) return hex(NAMES[text]);
  if (/^rgb\((0 0 0|255 255 255)\/1\)$/.test(text)) return text.startsWith("rgb(0") ? [0, 0, 0] : [1, 1, 1];
  const [, name, inside] = /^([\w-]+)\((.*)\)$/s.exec(text) ?? [];
  if (name === "light-dark") return colorOf(split(inside, ",")[side], side);
  if (name === "color-mix") {
    const [space, first, second] = split(inside, ",");
    const [color, percent] = split(first, " ");
    if (space === "in srgb") return blended(colorOf(color, side), parseFloat(percent) / 100, colorOf(second, side));
    const [a, b, part] = [toLab(cut(colorOf(color, side))), toLab(cut(colorOf(second, side))), parseFloat(percent) / 100];
    return fromLab(a.map((v, i) => v * part + b[i] * (1 - part)) as unknown as Rgb);
  }
  const [from, base, ...rest] = split(inside ?? "", " ");
  if (from !== "from") throw new Error(`This test does not know the color ${css}`);
  const rgb = colorOf(base, side);
  if (name === "oklch") {
    const [l, a, b] = toLab(rgb);
    // In degrees, as CSS counts them. Gray has no hue, and then it is 0.
    const c = Math.hypot(a, b);
    const channels = { l, c, h: c < 0.0001 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
    const [L, C, H] = rest.map((value) => math(value, channels));
    const turn = (H * Math.PI) / 180;
    return fromLab([L, C * Math.cos(turn), C * Math.sin(turn)]);
  }
  const [x, y, z] = times(RGB_TO_XYZ, rgb);
  // The space, then x, y, z, then "/ 1".
  return times(XYZ_TO_RGB, rest.slice(1, 4).map((value) => math(value, { x, y, z })));
};

/** The variables that count in a browser of today, for people who asked for nothing special. */
export const variablesOf = (css: string, theme = "ui"): Map<string, string> => {
  const modern = css.replace(/@(supports not \(color|media \(prefers-contrast)[\s\S]*?\}\}/g, "");
  return new Map([...modern.matchAll(new RegExp(`(--${theme}-colors-\\w+):([^;{}]+)`, "g"))].map(([, name, value]) => [name, value]));
};
/** What a color of the theme is in light (0) or dark (1) mode, as luminance. */
export const luminanceOf = (name: string, variables: ReadonlyMap<string, string>, side: 0 | 1): number =>
  luminance(colorOf(written(`var(--ui-colors-${name})`, variables), side));
/** Kinds of color blindness, each as somebody sees who has it whole. After Machado, Oliveira, and Fernandes, 2009. The first one is none. */
const EYES: readonly (number[][] | null)[] = [
  null,
  [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
];
/** How different two colors look, to most people and with each kind of color blindness: the distance in OKLab, times 100. 2 can hardly be seen. */
export const distancesBetween = (a: Rgb, b: Rgb): [all: number, protan: number, deutan: number, tritan: number] => EYES.map((eye) => {
  const [p, q] = [a, b].map((rgb) => toLab(eye ? cut(times(eye, cut(rgb))) : cut(rgb)));
  return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}) as [number, number, number, number];
/** As a hex code, for reports. */
export const hexOf = (rgb: Rgb): string => `#${cut(rgb).map((v) => Math.round(toCode(v) * 255).toString(16).padStart(2, "0")).join("")}`;
export const contrast = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
