import { Element, Modifier, rememberId, type Content, type ModifierChain } from "../../framework.ts";
import type { Look } from "../look/customize.ts";
import { colorRole } from "../theme/color-roles.ts";
import { messageOf, onlyGiven, type ControlMessage } from "./control-message.ts";
import { controlModifier } from "./form-css.ts";
import { FormHelperText } from "./form-helper-text.ts";
import { FormLabel } from "./form-label.ts";

export interface GroupDefaults extends Look<"label" | "error" | "helperText", "label" | "options" | "helperText"> {
  /** Next to each other instead of below each other. */
  row?: boolean;
}
export interface GroupOptions extends GroupDefaults, ControlMessage {
  /** What the group is about, above it. */
  label?: string;
  /** Something in it has to be chosen. The label gets a star. */
  required?: boolean;
}

/** Internal: a name, several controls, and a message. `group` makes the `<fieldset>`. */
export const GroupFrame = (p: GroupOptions, enabled: boolean, group: (modifier: ModifierChain, inside: Content) => void, content: Content): void => {
  const { colors = {}, parts = {} } = p;
  const id = rememberId("message");
  const message = messageOf(p);
  const isInvalid = Boolean(p.error);
  const frame = controlModifier({ isInvalid, isEnabled: enabled, colors: { error: colors.error, focused: colorRole("primary").text } })
    .css({ display: "inline-flex", "flex-direction": "column", "vertical-align": "top", "max-width": "100%" }).attrs({ "aria-describedby": message ? id : undefined });
  group(frame, () => {
    if (p.label) {
      FormLabel(p.label, {
        as: "legend", required: p.required, invalid: isInvalid, enabled, textStyle: p.textStyle, modifier: parts.label, colors: onlyGiven({ content: colors.label, error: colors.error }),
      });
    }
    Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": p.row ? "row" : "column", "flex-wrap": "wrap" }).overrideWith(parts.options) }, content);
    FormHelperText(message, {
      field: { id: null, labelId: null, messageId: id }, invalid: isInvalid, enabled, animationSpec: p.animationSpec, modifier: parts.helperText,
      colors: onlyGiven({ content: colors.helperText, error: colors.error }),
    });
  });
};
