import { Element, Modifier, rememberId, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { messageOf, onlyGiven, type ControlMessage } from "../form/control-message.ts";
import { FormControlLabel, type LabelPlacement } from "../form/form-control-label.ts";
import { FormHelperText } from "../form/form-helper-text.ts";
import type { Look } from "../look/customize.ts";
import type { WithRipple } from "../press/pressable.ts";
import type { ColorName } from "../theme/color-roles.ts";

/** `control` is the round area around the box, and `input` the native control over it, which has the focus. */
export type ChoiceParts = "control" | "input" | "label" | "helperText";
export type ChoiceColors = "checked" | "label" | "error" | "helperText";

export interface ChoiceDefaults extends WithRipple {
  /** Default: "medium" */
  size?: "small" | "medium";
  /** While it is on. "default" stays gray. Default: "primary" */
  color?: "default" | ColorName;
  /** Where the label is, seen from the control. Default: "end" */
  labelPlacement?: LabelPlacement;
  /** Moves it out by its own room, so that it lines up with the edge of what it is in. */
  edge?: "start" | "end";
}
export interface ChoiceOptions extends WithModifier, ControlMessage {
  /** Its name, next to it. A press on it counts too. */
  label?: string;
  /** The name for screen readers when no `label` is seen. */
  contentDescription?: string;
  /** false switches it off. Default: true */
  enabled?: boolean;
  /** Forms send it while the control is on. */
  name?: string;
  /** What forms send. Browsers send "on" when it is left out. */
  value?: string;
  /** It has to be on before a form is sent. The label gets a star. */
  required?: boolean;
}

export interface OwnModifiers {
  /** What people gave the component, unless something around the control has it. */
  outer: ModifierChain | undefined;
  /** For the native input. */
  input: ModifierChain;
}
type Framed = Omit<ChoiceOptions, "value" | "name"> & Pick<ChoiceDefaults, "labelPlacement"> & Look<ChoiceColors, ChoiceParts>;

/**
 * Internal: a control, with a name next to it and a message below, if it has them. What is around it depends on whether there is an
 * `error` property and not on whether something is wrong. Otherwise the control would be made again with the first mistake, and lose the
 * focus.
 */
export const ChoiceFrame = (p: Framed, enabled: boolean, control: (own: OwnModifiers) => void): void => {
  const { colors = {}, parts = {}, label } = p;
  const labeled = (outer: ModifierChain | undefined, input: ModifierChain) => {
    if (label === undefined) return control({ outer, input });
    FormControlLabel({
      label, labelPlacement: p.labelPlacement, enabled, required: p.required, invalid: Boolean(p.error), textStyle: p.textStyle, modifier: outer,
      colors: onlyGiven({ content: colors.label, error: colors.error }), parts: onlyGiven({ label: parts.label }),
    }, () => control({ outer: undefined, input }));
  };
  if (p.error === undefined && !p.helperText) return labeled(p.modifier, Modifier);

  const messageId = rememberId("message");
  const message = messageOf(p);
  const inside: Content = () => {
    labeled(undefined, Modifier.attrs({ "aria-invalid": p.error ? "true" : undefined, "aria-describedby": message ? messageId : undefined }));
    FormHelperText(message, {
      field: { id: null, labelId: null, messageId }, invalid: Boolean(p.error), enabled, animationSpec: p.animationSpec, modifier: parts.helperText,
      colors: onlyGiven({ content: colors.helperText, error: colors.error }),
    });
  };
  Element("div", {
    modifier: Modifier.css({ display: "inline-flex", "flex-direction": "column", "align-items": "flex-start", "vertical-align": "top", "max-width": "100%" }).overrideWith(p.modifier),
  }, inside);
};
