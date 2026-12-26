import { widgetCss } from "../../framework.ts";
import { Colors } from "../theme/theme.ts";

/**
 * Eight colors for series. The first one is the accent of the theme, and the others keep away from it, whatever it is:
 *
 * - Their lightness goes up and down, opposite to that of the accent. So two neighbors differ for everybody, also where hues look the same.
 * - Each has a hue of its own, and all of them move away from that of the accent. The nearest one is 30 degrees away.
 *
 * All of it is worked out by the browser, so it follows a theme around a part of the page and both color modes. tests/chart-colors.test.ts
 * measures the result for many accents: 3:1 on every surface, and the distance of neighbors for people who cannot tell some colors apart.
 */
interface Tones {
  light: number;
  dark: number;
  /** An accent that is lighter than this counts as a light one. */
  middle: number;
  chroma: number;
}
const ON_LIGHT: Tones = { light: 0.58, dark: 0.39, middle: 0.5, chroma: 0.14 };
const ON_DARK: Tones = { light: 0.86, dark: 0.62, middle: 0.74, chroma: 0.13 };
/** Indigo, sky, wine, pink, brown, olive, and petrol. None of them is the red or green that stands for bad or good. */
const HUES = [294, 251, 13, 359, 75, 86, 204];
const AWAY = 30;

/** 0 or 1 in the arithmetic of CSS: whether something is above 0. */
const isAbove0 = (n: string): string => `clamp(0, (${n}) * 1000, 1)`;
const hueFrom = (hue: number): string => {
  // From -180 to 180, however the two lie on the circle.
  const far = `(${hue} - h - 360 * ${isAbove0(`${hue} - h - 180`)} + 360 * ${isAbove0(`h - ${hue} - 180`)})`;
  // Gray has no hue to keep away from.
  const away = `${AWAY} * min(1, c * 20)`;
  return `calc(h + ${far} * (1 - ${away} / 180) + (1 - 2 * ${isAbove0(`0 - ${far}`)}) * ${away})`;
};
const colorOf = (hue: number, isLikeAccent: boolean, { light, dark, middle, chroma }: Tones): string => {
  const [own, other] = isLikeAccent ? [dark, light] : [light, dark];
  return `oklch(from ${Colors.primary} calc(${own} + ${Math.round((other - own) * 100) / 100} * ${isAbove0(`l - ${middle}`)}) ${chroma} ${hueFrom(hue)})`;
};

/** The accent, dark enough on light pages and light enough on dark ones: `y` is the luminance, see color-from-accent.ts. */
const blend = (keep: string, white: string): string =>
  `color(from ${Colors.primary} xyz calc(x * ${keep} + 0.9505 * ${white}) calc(y * ${keep} + ${white}) calc(z * ${keep} + 1.089 * ${white}) / 1)`;
const ACCENT = `light-dark(${blend("min(1, 0.215 / max(y, 0.001))", "0")}, ${blend("(1 - max(0, (0.2 - y) / (1.001 - y)))", "max(0, (0.2 - y) / (1.001 - y))")})`;

/** The colors of series one to eight in charts, for shapes of your own next to them. They follow the accent of the theme. */
export const chartColors: readonly string[] = [ACCENT, ...HUES.map((hue, i) => `light-dark(${colorOf(hue, i % 2 === 1, ON_LIGHT)}, ${colorOf(hue, i % 2 === 1, ON_DARK)})`)];

/** Browsers from before 2024 cannot make a color out of another one. They get what the default accent gives. */
const PLAIN = [["#cd6113", "#ff8a36"], ["#3e348c", "#7d7ad1"], ["#207fc8", "#89d8ff"], ["#771851", "#bf6392"], ["#ad5698", "#ffafef"], ["#574400", "#978700"], ["#818000", "#d6d96e"], ["#00566c", "#009aaf"]];
export const useChartColors = widgetCss("ui-chart-colors", [
  `@supports not (color:oklch(from red l c h)){[data-ui-series]{color:${Colors.primary}}${PLAIN.map(([light, dark], i) => (i ? `[data-ui-series="${i}"]{color:var(--k-light,${light}) var(--k-dark,${dark})}` : "")).join("")}[data-ui-on-series]{color:#fff}}`,
]);
