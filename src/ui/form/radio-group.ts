import { BasicRadio, BasicRadioGroup, key, rememberId, Arrangement, Element, Modifier, Row, type WithModifier } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Text } from "../text/text.ts";
import { Typography } from "../theme/theme.ts";
import { ErrorText, withErrorLine, type ControlMessage } from "./control-message.ts";
import { boxLook, choiceText, rowLook, useMarkCss, type ChoiceColors } from "./choice-look.ts";
import type { Option } from "./select.ts";

/** `label` is the name of the group, `options` holds all choices, and `option` is one of them with its `box`. */
export interface RadioGroupLook extends Look<ChoiceColors, "label" | "options" | "option" | "box" | "message"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { radioGroup: RadioGroupLook }
}

export interface RadioGroupProps extends WithModifier, RadioGroupLook, ControlMessage {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly Option[];
  enabled?: boolean;
  /** Forms send the chosen value under this name. */
  name?: string;
  required?: boolean;
}
/** One of a few choices, with all of them in view. */
export const RadioGroup = (props: RadioGroupProps): void => {
  useMarkCss();
  const p = withErrorLine({ ...props, ...lookFor("radioGroup", props) });
  const messageId = rememberId("message");
  const { colors = {}, parts = {}, enabled } = p;
  // One radio button cannot be wrong, only the group. A plain fieldset has no way to say so.
  const invalid = p.error ? Modifier.attrs({ role: "radiogroup", "aria-label": p.label, "aria-invalid": "true", "aria-describedby": messageId }) : undefined;
  BasicRadioGroup({
    value: p.value, onValueChange: p.onValueChange, enabled, name: p.name, required: p.required, modifier: p.error === undefined ? p.modifier : Modifier.then(invalid).then(p.modifier),
  }, () => {
    Text(p.label, { as: "legend", style: Typography.label, color: colors.label, modifier: Modifier.alpha(enabled === false ? 0.5 : 1).overrideWith(parts.label) });
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(20), modifier: parts.options }, () => {
      for (const o of p.options) {
        key(o.value, () => {
          const isOn = enabled !== false && o.enabled !== false;
          Element("label", { modifier: rowLook({ textStyle: p.textStyle, contentPadding: p.contentPadding }, isOn).overrideWith(parts.option) }, () => {
            BasicRadio({ value: o.value, enabled: o.enabled, modifier: boxLook({ shape: "50%", ...given(p) }, isOn).overrideWith(parts.box) });
            Text(o.label, { modifier: choiceText });
          });
        });
      }
    });
    ErrorText(p, messageId);
  });
};
const given = ({ shape, colors }: RadioGroupLook): RadioGroupLook => ({ colors, ...(shape !== undefined && { shape }) });
