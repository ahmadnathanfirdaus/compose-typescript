type Rgb = readonly [red: number, green: number, blue: number];
/** Cameras add glare, shadow, and blur. Below this, codes that read well on a screen fail at a till or on paper. */
export const LEAST_CONTRAST = 4;

const luminance = (rgb: Rgb): number => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** What to tell the developer about these colors. null when they are fine. */
export const colorProblem = (color: Rgb, background: Rgb): string | null => {
  const [dark, light] = [luminance(color), luminance(background)];
  const contrast = (Math.max(dark, light) + 0.05) / (Math.min(dark, light) + 0.05);
  if (contrast < LEAST_CONTRAST) return `The colors of this QrCode have a contrast of ${contrast.toFixed(1)}:1, and many scanners need at least ${LEAST_CONTRAST}:1.`;
  return dark > light ? "This QrCode is light on dark, which some scanners cannot read. Swap `color` and `backgroundColor`." : null;
};

/** Any CSS color as numbers, also oklch() and color-mix(). null for browsers without a canvas, such as the ones of tests. */
const readColor = (color: string): Rgb | null => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context?.getImageData) return null;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 1, 1);
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
};

/** Only used while developing. The colors may be variables, so they are read from the page. */
export const warnAboutColors = (code: Element): void => {
  const [background, squares] = [code.querySelector("rect"), code.querySelector("path")].map((el) => el && readColor(getComputedStyle(el).fill));
  const problem = background && squares && colorProblem(squares, background);
  if (problem) console.warn(problem, code);
};
