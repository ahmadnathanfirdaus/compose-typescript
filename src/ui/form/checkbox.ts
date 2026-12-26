import { BasicCheckbox, BasicTriStateCheckbox, Element, type ModifierChain, type ToggleableState, type WithModifier } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Text } from "../text/text.ts";
import { WithMessage, withErrorLine, type ControlMessage } from "./control-message.ts";
import { boxLook, choiceText, rowLook, useMarkCss, type ChoiceColors } from "./choice-look.ts";

/** `shape` belongs to the box. */
export interface CheckboxLook extends Look<ChoiceColors, "box" | "label" | "message"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { checkbox: CheckboxLook }
}

interface BoxProps extends WithModifier, CheckboxLook, ControlMessage {
  label: string;
  hideLabel?: boolean;
  enabled?: boolean;
  name?: string;
  /** What forms send while it is on. Browsers send "on" when it is left out. */
  value?: string;
  required?: boolean;
}

const Labeled = (props: BoxProps, box: (shared: { modifier: ModifierChain } & Pick<BoxProps, "name" | "value" | "required" | "enabled"> & { contentDescription?: string }) => void): void => {
  useMarkCss();
  const p = withErrorLine({ ...props, ...lookFor("checkbox", props) });
  WithMessage(p, (own) => Element("label", { modifier: rowLook(p, p.enabled).overrideWith(own.modifier) }, () => {
    box({
      name: p.name, value: p.value, required: p.required, enabled: p.enabled, contentDescription: p.hideLabel ? p.label : undefined,
      modifier: boxLook(p, p.enabled).then(own.input).overrideWith(p.parts?.box),
    });
    if (!p.hideLabel) Text(p.label, { modifier: choiceText.overrideWith(p.parts?.label) });
  }));
};

export interface CheckboxProps extends BoxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}
/** Yes or no, for something that is sent later. */
export const Checkbox = (p: CheckboxProps): void => {
  Labeled(p, (shared) => BasicCheckbox({ ...shared, checked: p.checked, onCheckedChange: p.onCheckedChange }));
};

export interface TriStateCheckboxProps extends BoxProps {
  state: ToggleableState;
  /** The app decides what comes next. Usually "indeterminate" turns everything on. */
  onClick: () => void;
}
/** A checkbox for a group: on, off, or a dash when only some of its children are on. It has the look of a Checkbox. */
export const TriStateCheckbox = (p: TriStateCheckboxProps): void => {
  Labeled(p, (shared) => BasicTriStateCheckbox({ ...shared, state: p.state, onClick: p.onClick }));
};
