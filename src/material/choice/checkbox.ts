import { BasicTriStateCheckbox, type Content } from "../../framework.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { BOX_CHECKED, BOX_EMPTY, BOX_PARTLY } from "../form/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { ChoiceFrame, type ChoiceColors, type ChoiceDefaults, type ChoiceOptions, type ChoiceParts } from "./choice-frame.ts";
import { SwitchBase } from "./switch-base.ts";

/** `checked` is the box while it is on, and `unchecked` while it is not. `shape` and `contentPadding` belong to the round area around it. */
export interface CheckboxDefaults extends Look<ChoiceColors | "unchecked", ChoiceParts | "icon">, ChoiceDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { checkbox: CheckboxDefaults }
}
export interface CheckboxProps extends ChoiceOptions, CheckboxDefaults {
  /** Whether it is on. */
  checked: boolean;
  /** Gets the new state after a press. */
  onCheckedChange: (checked: boolean) => void;
  /** Neither on nor off, for a group of which only some are on. It says nothing about `checked`, and a press asks for the opposite of that. */
  indeterminate?: boolean;
  /** Instead of the box, while it is off. */
  icon?: Content;
  /** Instead of the box with a tick. */
  checkedIcon?: Content;
  /** Instead of the box with a dash. */
  indeterminateIcon?: Content;
}

/**
 * Yes or no, or one of several that can all be on: `Checkbox({ label: "I agree", ...form.field("agreed") })`. Without a `label` it needs a
 * `contentDescription`, or a FormControlLabel around it.
 */
export const Checkbox = (props: CheckboxProps): void => {
  const p: CheckboxProps = { ...props, ...lookFor("checkbox", props) };
  const { checked, indeterminate = false, parts = {} } = p;
  const enabled = isEnabledHere(p.enabled);
  const draw = (own: Content | undefined, shape: string) => own ?? (() => SvgIcon(shape, { modifier: parts.icon }));
  ChoiceFrame(p, enabled, (own) => {
    SwitchBase({ ...p, isOn: checked || indeterminate, isEnabled: enabled, offColor: p.colors?.unchecked }, own, (modifier) => {
      BasicTriStateCheckbox({
        state: indeterminate ? "indeterminate" : checked ? "on" : "off", onClick: () => p.onCheckedChange(!checked), enabled, name: p.name, value: p.value, required: p.required,
        contentDescription: p.contentDescription, modifier,
      });
    }, indeterminate ? draw(p.indeterminateIcon, BOX_PARTLY) : checked ? draw(p.checkedIcon, BOX_CHECKED) : draw(p.icon, BOX_EMPTY));
  });
};
