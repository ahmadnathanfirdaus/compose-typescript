import { forOldBrowsers } from "./old-browsers.ts";

type Pair = { light: string; dark: string };
interface OldOptions {
  light?: Record<string, string | undefined>;
  dark?: Record<string, string | undefined>;
  fontFamily?: string;
  headingFontFamily?: string;
  shapes?: Record<string, string | undefined>;
  motion?: Record<string, string | undefined>;
}

/** Until 0.3.0: what createApp() took as `theme` in 0.1, as changes to the theme of today. A mode without a value keeps what it has. */
export const changesFromOldOptions = ({ light = {}, dark = {}, fontFamily, headingFontFamily, shapes, motion }: OldOptions, now: (color: string) => Pair) => {
  const colors = Object.fromEntries([...new Set([...Object.keys(light), ...Object.keys(dark)])].map((role): [string, Pair] => {
    const { light: l = now(role).light, dark: d = now(role).dark } = { light: light[role], dark: dark[role] };
    return [role, { light: l, dark: d }];
  }));
  const css = colors.primary?.light ? forOldBrowsers({ primary: [colors.primary.light, colors.primary.dark], given: Object.keys(colors) }) : [];
  return { colors, css, fonts: { ...(fontFamily && { body: fontFamily }), ...(headingFontFamily && { heading: headingFontFamily }) }, corners: { ...shapes }, motion: { ...motion } };
};
