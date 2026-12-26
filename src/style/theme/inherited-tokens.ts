import { currentRegistry } from "../css-registry.ts";
import { MODE_ATTRIBUTE, switchesOf } from "./modes.ts";

/** The values and the color mode of the ThemeScope around an element, for a copy of it that is shown somewhere else. */
export const inheritedTokens = (element: Element): Record<string, string> => {
  const computed = getComputedStyle(element);
  const values = [...currentRegistry().tokens.keys()].map((name) => [name, computed.getPropertyValue(name)] as const).filter(([, value]) => value);
  const mode = element.closest(`[${MODE_ATTRIBUTE}]`)?.getAttribute(MODE_ATTRIBUTE);
  return { ...Object.fromEntries(values), ...switchesOf(mode ?? undefined) };
};
