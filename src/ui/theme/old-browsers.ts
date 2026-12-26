import { mix } from "../../framework.ts";

type Pair = readonly [light: string, dark: string];
/** The same accent in both modes, as far as it is known. */
export interface Accent {
  primary?: Pair;
  /** Colors that the app gave itself, which stay as they are. */
  given?: readonly string[];
}
const RELIEF: Record<string, Pair> = {
  onPrimary: ["#231000", "#231000"], primaryEdge: ["#b84a00", "#a84500"], primaryText: ["#a63f00", "#ffa364"], inversePrimary: ["#ffa364", "#a63f00"],
  selected: ["#fff1e5", "#3a2b1f"], primaryContainer: ["#ffd9bf", "#5a3718"],
  errorContainer: ["#fad7d3", "#4a2220"], successContainer: ["#d3ecdc", "#1c3b2a"], warningContainer: ["#fbe5bb", "#443312"],
  onError: ["#fff", "#000"], onSuccess: ["#fff", "#000"], onWarning: ["#fff", "#000"],
};

/**
 * Browsers from before 2024 cannot make a color out of another one with oklch(from ...). An accent that is mixed with black or white
 * until white or black text can be read on it works for every color. The two switches are those of the framework for light and dark.
 */
export const forOldBrowsers = ({ primary, given = [] }: Accent = {}): string[] => {
  const ownText = given.includes("onPrimary");
  const colors: Record<string, Pair> = !primary ? RELIEF : {
    ...(!ownText && { primary: [mix(primary[0], 55, "#000"), mix(primary[1], 55, "#fff")], onPrimary: ["#fff", "#000"] }),
    primaryEdge: [mix(primary[0], 35, "#000"), mix(primary[1], 40, "#000")],
    primaryText: [mix(primary[0], 45, "#000"), mix(primary[1], 45, "#fff")],
    inversePrimary: [mix(primary[0], 45, "#fff"), mix(primary[1], 45, "#000")],
    selected: [mix(primary[0], 12, "#fff"), mix(primary[1], 18, "#24272b")], primaryContainer: [mix(primary[0], 25, "#fff"), mix(primary[1], 30, "#24272b")],
  };
  const css = Object.entries(colors).filter(([name]) => name === "primary" || !given.includes(name))
    .map(([name, [light, dark]]) => `--ui-colors-${name}:var(--k-light,${light}) var(--k-dark,${dark})`);
  return css.length ? [`@supports not (color:oklch(from red l c h)){:root,[data-k-mode]{${css.join(";")}}}`] : [];
};
