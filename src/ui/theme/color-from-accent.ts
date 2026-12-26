/**
 * Colors that go with any other color, worked out by the browser, so they follow a theme and both color modes. Contrast is a matter of
 * luminance, which is `y` in the color space xyz. The numbers keep 4.5:1 for text and 3:1 for the shape of a key, for every color:
 * tests/ui-look-colors.test.ts.
 */
const lightDark = (light: string, dark: string): string => `light-dark(${light}, ${dark})`;
/** 1 above this luminance, 0 below. */
const above = (luminance: number): string => `clamp(0, (y - ${luminance}) * 1000, 1)`;

/** `keep` of the color and `white` of white, and never see-through. Never leaves the colors a screen can show, unlike another lightness with the same chroma. */
const blend = (color: string, keep: string, white: string): string =>
  `color(from ${color} xyz calc(x * ${keep} + 0.9505 * ${white}) calc(y * ${keep} + ${white}) calc(z * ${keep} + 1.089 * ${white}) / 1)`;
/** Darker until it has this luminance. A darker color stays. */
const atMost = (color: string, luminance: number): string => blend(color, `min(1, ${luminance} / max(y, 0.001))`, "0");
/** How much white it takes until the color has this luminance. */
const share = (luminance: number): string => `max(0, (${luminance} - y) / (1.001 - y))`;

/** Nearly black with a touch of the color, or white, whichever can be read on it. */
export const readableOn = (color: string): string => blend(color, "clamp(0, y - 0.18, 0.02)", `(1 - ${above(0.18)})`);

/** For what is chosen: somebody who gives it another color, but none for its text, gets one that can be read on it. */
export const selectedContentOf = <C extends string | undefined>({ selected, selectedContent }: { selected?: string; selectedContent?: string }, usual: C): string | C =>
  selectedContent ?? (selected ? readableOn(selected) : usual);

/** The color as text on any surface of the theme. A lower lightness keeps the color stronger, and the luminance decides in the end. */
export const asText = (color: string): string => lightDark(darkText(color), lightText(color));
const darkText = (color: string): string => atMost(`oklch(from ${color} min(l, 0.5) min(c, 0.16) h)`, 0.1);
const lightText = (color: string): string => `oklch(from ${color} max(l, 0.81) min(c, 0.13) h)`;
/** The same on `inverseSurface`, which is dark on light pages. */
export const asInverseText = (color: string): string => lightDark(lightText(color), darkText(color));

/** Darker where the color is above `from`, but never above `most`. Below it is lighter, with the luminance `to`. */
const side = (color: string, from: number, to: number, most: number): string => blend(
  color, `(min(0.42, ${most} / max(y, 0.001)) * ${above(from)} + (1 - ${share(to)}) * (1 - ${above(from)}))`, `(${share(to)} * (1 - ${above(from)}))`,
);
/**
 * The side of a key of that color. Mostly darker. A light key gets a side that can be seen on a light page, and a dark key one that can
 * be seen on a dark page.
 */
export const edgeOf = (color: string): string => lightDark(side(color, 0.03, 0.13, 0.18), side(color, 0.25, 0.42, 1));

/** How gray the color is. Gray cannot tint anything, so it has to be darker instead. */
const GRAY = "(1 - min(c, 0.1) * 10)";
/** A quiet area in the tint of the color, for what is chosen. Always as light, so text on it can be read. */
export const tintOf = (color: string): string => lightDark(
  `oklch(from ${color} calc(0.965 - 0.05 * ${GRAY}) calc(min(c, 0.2) * 0.12) h)`, `oklch(from ${color} calc(0.3 + 0.05 * ${GRAY}) calc(min(c, 0.2) * 0.17) h)`,
);
/** The same, but strong enough to be a key that is on. */
export const strongTintOf = (color: string): string => lightDark(
  `oklch(from ${color} calc(0.9 - 0.01 * ${GRAY}) calc(min(c, 0.2) * 0.36) h)`, `oklch(from ${color} calc(0.38 + 0.01 * ${GRAY}) calc(min(c, 0.2) * 0.32) h)`,
);
