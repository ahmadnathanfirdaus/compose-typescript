import { widgetCss } from "../../framework.ts";
import { Colors } from "../theme/theme.ts";

/**
 * Eight colors for series. The first one is the accent of the theme, and the others keep away from it, whatever it is:
 *
 * - Their lightness goes up and down, opposite to that of the accent. So two neighbors differ for everybody, also where hues look the same.
 * - Each has a hue of its own, and all of them move away from that of the accent. The nearest one is 30 degrees away.
 *
 * All of it is worked out by the browser, so it follows a theme around a part of the page and both color modes. tests/chart-colors.test.ts
 * measures the result for many accents: 3:1 on the page and on paper, and the distance of neighbors for people who cannot tell some colors apart.
 */
interface Tones {
  light: number;
  dark: number;
  /** An accent that is lighter than this counts as a light one. */
  middle: number;
  chroma: number;
}
const ON_LIGHT: Tones = { light: 0.62, dark: 0.41, middle: 0.5, chroma: 0.14 };
const ON_DARK: Tones = { light: 0.86, dark: 0.62, middle: 0.74, chroma: 0.13 };
/** Wine, gold, purple, pink, brown, green, and teal. None of them is the red or green that stands for bad or good. */
const HUES = [350, 106, 273, 324, 92, 184, 223];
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

/** The accent, dark enough on light pages and light enough on dark ones: `y` is the luminance, see tones.ts. */
const blend = (keep: string, white: string): string =>
  `color(from ${Colors.primary} xyz calc(x * ${keep} + 0.9505 * ${white}) calc(y * ${keep} + ${white}) calc(z * ${keep} + 1.089 * ${white}) / 1)`;
const ACCENT = `light-dark(${blend("min(1, 0.29 / max(y, 0.001))", "0")}, ${blend("(1 - max(0, (0.19 - y) / (1.001 - y)))", "max(0, (0.19 - y) / (1.001 - y))")})`;

/** The colors of series one to eight in charts, for shapes of your own next to them. They follow the accent of the theme. */
export const chartColors: readonly string[] = [ACCENT, ...HUES.map((hue, i) => `light-dark(${colorOf(hue, i % 2 === 1, ON_LIGHT)}, ${colorOf(hue, i % 2 === 1, ON_DARK)})`)];

/** Browsers from before 2024 cannot make a color out of another one. They get what the default accent gives. */
const PLAIN = [["#1976d2", "#90caf9"], ["#831c42", "#c46180"], ["#9a8700", "#e6d267"], ["#57328a", "#9073ca"], ["#be609d", "#ffafeb"], ["#694200", "#a78000"], ["#00a072", "#75ecba"], ["#005e66", "#009da0"]];
export const useChartColors = widgetCss("material-chart-colors", [
  `@supports not (color:oklch(from red l c h)){[data-m-series]{color:${Colors.primary}}${PLAIN.map(([light, dark], i) => (i ? `[data-m-series="${i}"]{color:var(--k-light,${light}) var(--k-dark,${dark})}` : "")).join("")}[data-m-on-series]{color:#fff}}`,
]);
