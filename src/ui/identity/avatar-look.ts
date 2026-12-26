import { Modifier, type ModifierChain, type Size } from "../../framework.ts";
import { readableOn } from "../theme/color-from-accent.ts";
import { Colors } from "../theme/theme.ts";

/** 24, 32, 40, 56, and 96px at the usual text size. They grow with the text. */
export type AvatarSize = "extraSmall" | "small" | "medium" | "large" | "extraLarge";
const SIZES: Record<AvatarSize, number> = { extraSmall: 24, small: 32, medium: 40, large: 56, extraLarge: 96 };
export const pixelsOf = (size: AvatarSize | number = "medium"): number => (typeof size === "number" ? size : SIZES[size]);
/** Initials are text, so the circle has to grow with them when people make text larger. */
export const rem = (pixels: number): string => `${pixels / 16}rem`;

/** Twelve colors that are easy to tell apart. All have the same lightness, so letters on any of them have more than 7:1. */
const HUES = [25, 50, 75, 105, 135, 160, 190, 220, 250, 280, 315, 350];
export const TONES = HUES.length;
const byMode = (light: string, dark: string): string => `var(--k-light,${light}) var(--k-dark,${dark})`;
const toned = (number: number): readonly [container: string, content: string] => {
  const hue = HUES[number % HUES.length];
  return [byMode(`oklch(0.86 0.075 ${hue})`, `oklch(0.4 0.075 ${hue})`), byMode(`oklch(0.32 0.08 ${hue})`, `oklch(0.95 0.03 ${hue})`)];
};

interface CircleLook {
  size: number;
  /** Of the letters, as a share of the size. */
  letters?: number;
  /** One of the twelve colors, or null for a quiet one. */
  tone: number | null;
  shape?: Size;
  container?: string;
  content?: string;
  border?: string;
  /** A button has a line of its own, and this one would take the place of its focus ring. */
  isButton?: boolean;
}
export const circleLook = ({ size, letters = 0.4, tone, shape = "50%", container, content, border, isButton }: CircleLook): ModifierChain => {
  const usual = tone === null ? [Colors.surfaceVariant, Colors.onSurface] : toned(tone);
  const m = Modifier.size(rem(size)).background(container ?? usual[0]).color(content ?? (container ? readableOn(container) : usual[1])).borderRadius(shape)
    .css({
      "font-size": `max(0.8125rem, ${rem(size * letters)})`, "font-weight": "650", "line-height": "1", "letter-spacing": "0", "white-space": "nowrap", "user-select": "none",
      // Seen in contrast themes only, where the color of the circle is gone.
      ...(!isButton && { outline: "1px solid transparent", "outline-offset": "-1px" }),
    });
  return border ? m.shadow(`0 0 0 2px ${border}`) : m;
};
