import { Element, mix, Modifier, type ModifierChain, type OptionState } from "../../framework.ts";
import { useForcedColors } from "../../building-blocks/index.ts";
import { paperModifier } from "../paper/paper.ts";
import type { Elevation } from "../theme/shadows.ts";
import { Colors, denseHeight, TextStyles } from "../theme/theme.ts";
import { lightDark } from "../theme/tones.ts";
import { colorRole } from "../theme/color-roles.ts";
import { variantModifier } from "../typography/typography.ts";

/** Internal: the paper that a list of options lies on. */
export const listLook = (elevation: Elevation): ModifierChain => {
  // Contrast themes take the color of a chosen option away.
  useForcedColors();
  return paperModifier({ elevation }).then(variantModifier("body1")).css({ "background-clip": "padding-box" });
};

/** Of the color of chosen options, in light and in dark mode: as it is, below the pointer, and where the arrow keys are. */
const CHOSEN = { rest: [8, 16], over: [12, 24], active: [20, 28] } as const;

export interface RowLook {
  /** Of chosen ones. */
  color?: string;
  /** Before the text. */
  indent?: number;
  modifier?: ModifierChain;
}
/** Internal: one option of a list. */
export const rowLook = ({ isActive, isSelected, isEnabled }: Pick<OptionState, "isActive" | "isSelected" | "isEnabled">, { color, indent = 16, modifier }: RowLook = {}): ModifierChain => {
  const base = color ?? colorRole("primary").text;
  const chosen = (tone: keyof typeof CHOSEN) => lightDark(mix(base, CHOSEN[tone][0], "transparent"), mix(base, CHOSEN[tone][1], "transparent"));
  let m = Modifier.css({
    display: "flex", "align-items": "center", cursor: isEnabled ? "pointer" : "default", "min-height": `max(36px, ${denseHeight(48, 2)})`, padding: "6px 16px", "overflow-wrap": "anywhere", "-webkit-tap-highlight-color": "transparent",
    "background-color": isActive ? (isSelected ? chosen("active") : Colors.actionFocus) : isSelected ? chosen("rest") : "transparent",
  }).sm((at) => at.css({ "min-height": denseHeight(36, 2) }));
  if (indent !== 16) m = m.css({ "padding-inline-start": `${indent}px` });
  // Where the keyboard is. The focus itself stays in the field.
  if (isActive) m = m.css({ outline: "2px solid var(--k-ring,CanvasText)", "outline-offset": "-2px" });
  else if (isEnabled) m = m.hover((at) => at.css({ "background-color": isSelected ? chosen("over") : Colors.actionHover }));
  if (!isEnabled) m = m.alpha(0.38);
  return m.overrideWith(modifier);
};

/** Internal: the name above a group of options. It stays in view while they scroll. */
export const groupHeading = (sticksAt: number, modifier?: ModifierChain) => (group: string): void => Element("div", {
  modifier: Modifier.css({ ...lineOf(), position: "sticky", top: `${sticksAt}px`, "z-index": "1", "background-color": Colors.backgroundPaper, padding: "0 16px" }).color(Colors.textSecondary).overrideWith(modifier), text: group,
});
const lineOf = (): Record<string, string> => ({
  "font-family": TextStyles.subtitle2.fontFamily!, "font-size": "0.875rem", "font-weight": String(TextStyles.subtitle2.fontWeight), "line-height": denseHeight(48, 2),
});
