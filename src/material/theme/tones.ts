/**
 * Colors made from any other color, worked out by the browser, so they follow a theme and both color modes. They are only used for
 * colors that an app gives itself. Contrast is a matter of luminance, which is `y` in the color space xyz. The numbers keep 4.5:1 for
 * text, for every color: tests/material-colors.test.ts.
 */
import { mix } from "../../framework.ts";

export const lightDark = (light: string, dark: string): string => (light === dark ? light : `light-dark(${light}, ${dark})`);

/** 1 above this luminance, 0 below. */
const above = (luminance: number): string => `clamp(0, (y - ${luminance}) * 1000, 1)`;
/** `keep` of the color and `white` of white, and never see-through. Always a color that a screen can show. */
const blend = (color: string, keep: string, white: string): string =>
  `color(from ${color} xyz calc(x * ${keep} + 0.9505 * ${white}) calc(y * ${keep} + ${white}) calc(z * ${keep} + 1.089 * ${white}) / 1)`;

/** White, or nearly black with a touch of the color, whichever can be read on it. */
export const contrastTextOn = (color: string): string => blend(color, "clamp(0, y - 0.18, 0.02)", `(1 - ${above(0.18)})`);

/** The darker tone, for what the pointer is over. Dark text on it can still be read, so then it is less dark. */
export const darkToneOf = (color: string): string => blend(color, `max(0.46, ${above(0.18)} * min(1, 0.185 / max(y, 0.001) + 0.09))`, "0");
/** The lighter tone: a fifth of white. */
export const lightToneOf = (color: string): string => `color-mix(in srgb, ${color} 80%, #fff)`;

/** With this much white over it, in percent, for a pale area in the color. */
export const withWhite = (color: string, percent: number): string => `color-mix(in srgb, ${color} ${100 - percent}%, rgb(255 255 255/1))`;
/** With this much black over it, in percent. */
export const withBlack = (color: string, percent: number): string => `color-mix(in srgb, ${color} ${100 - percent}%, rgb(0 0 0/1))`;

/** The color as text, an icon, or a line on paper of every elevation. A color that can be read already stays as it is. */
export const textToneOf = (color: string): string => lightDark(
  blend(color, "min(1, 0.165 / max(y, 0.001))", "0"),
  blend(color, "(1 - max(0, (0.43 - y) / (1.001 - y)))", "max(0, (0.43 - y) / (1.001 - y))"),
);

/** How much of a color lies over what is below it, in light and in dark mode, in percent. */
const TINTS = { hover: [4, 8], selected: [8, 16], focus: [12, 12], activated: [12, 24], line: [50, 50], underline: [40, 40] } as const;
export type Tint = keyof typeof TINTS;
/** A color that lets most of the background through: `hover` and `selected` for areas, `line` for the border of an outlined button. */
export const tintOf = (color: string, tint: Tint): string => {
  const [light, dark] = TINTS[tint];
  return lightDark(mix(color, light, "transparent"), mix(color, dark, "transparent"));
};
