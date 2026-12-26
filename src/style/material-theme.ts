import { emit, type Content } from "../runtime/composer.ts";
import { Modifier } from "./modifier.ts";
import { MODE_ATTRIBUTE } from "./theme/modes.ts";
import { DERIVED, kebab, type ColorRole, type Theme } from "./theme.ts";

export interface MaterialThemeProps extends Theme {
  /** Shows this part in light or dark mode, whatever the page has. */
  mode?: "light" | "dark";
}

/** A color for both modes. A role given for one mode only is used in both. */
const bothModes = (light?: string, dark?: string): string => (light && dark && light !== dark ? `light-dark(${light}, ${dark})` : (light ?? dark)!);

const variablesOf = ({ light = {}, dark = {}, fontFamily, headingFontFamily, shapes = {}, motion = {} }: Theme): Record<string, string> => {
  const vars: Record<string, string> = {};
  const roles = new Set([...Object.keys(light), ...Object.keys(dark)]) as Set<ColorRole>;
  // Derived colors were computed for the whole page, so they are computed again from the new ones.
  if (roles.size) for (const [role, value] of Object.entries(DERIVED)) vars[`--k-${kebab(role)}`] = value;
  for (const role of roles) vars[`--k-${kebab(role)}`] = bothModes(light[role], dark[role]);
  for (const [name, v] of Object.entries(shapes)) vars[`--k-shape-${kebab(name)}`] = v;
  for (const [name, v] of Object.entries(motion)) vars[`--k-motion-${name}`] = v;
  if (fontFamily) vars["--k-font-body"] = fontFamily;
  if (fontFamily || headingFontFamily) vars["--k-font-heading"] = headingFontFamily ?? fontFamily!;
  return vars;
};

/** Changes colors, fonts, shapes, or motion for part of a page. Anything left out keeps its value. */
export const MaterialTheme = (theme: MaterialThemeProps, content: Content): void => {
  // The box itself is not laid out; it only carries the variables and the inherited text color and font.
  const look = Modifier.css({ display: "contents", color: "var(--k-on-surface)", ...(theme.fontFamily && { "font-family": "var(--k-font-body)" }) });
  emit("div", look.css(variablesOf(theme)).attrs({ "data-k-through": "", [MODE_ATTRIBUTE]: theme.mode }).toProps(), content);
};
