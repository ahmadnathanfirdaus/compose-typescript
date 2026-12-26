import { Modifier, widgetCss, type ModifierChain } from "../../framework.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors } from "../theme/theme.ts";

/** What people can type in or open, in the order in which it is likely. */
export const INPUT = ":is(input,textarea,select)";
const LABEL = "[data-m-label]";

/**
 * The color of a label follows what is going on in its control. It is in the lowest layer, so a color that somebody gives wins, and it
 * needs no script: also a field that is focused before the page comes to life looks right.
 */
const useControlCss = widgetCss("material-control", [
  `${LABEL}{color:${Colors.textSecondary}}`,
  `[data-m-control]:has(${INPUT}:focus)>${LABEL}{color:var(--m-accent)}`,
  `[data-m-control][data-m-off]>${LABEL}{color:${Colors.textDisabled}}`,
  `[data-m-control][data-m-error]>${LABEL}{color:var(--m-error)}`,
]);

export interface ControlState {
  color?: ColorName;
  isInvalid: boolean;
  isEnabled: boolean;
  /** Instead of those of the theme. */
  colors?: { focused?: string; error?: string };
}
/** Internal: for the element around a control and its label. */
export const controlModifier = ({ color = "primary", isInvalid, isEnabled, colors = {} }: ControlState): ModifierChain => {
  useControlCss();
  return Modifier.attrs({ "data-m-control": "", "data-m-off": isEnabled ? undefined : "", "data-m-error": isInvalid ? "" : undefined })
    .css({ "--m-accent": isInvalid ? "var(--m-error)" : colors.focused ?? colorRole(color).text, "--m-error": colors.error ?? Colors.errorText });
};
/** Internal: for the label in it. */
export const labelMark = (): ModifierChain => {
  useControlCss();
  return Modifier.attr("data-m-label", "");
};
