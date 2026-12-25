import { forcedShape } from "../../style/forced-colors.ts";
import { key } from "../../runtime/composer.ts";
import { rememberId } from "../../runtime/remember.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Box } from "../layout/box.ts";
import { Column, Row } from "../layout/flex.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import { touchSize, useTouchCss } from "../overlay/touch-size.ts";
import { FieldFrame, fieldAria, fieldLook, type FieldProps } from "./field.ts";

export interface Option {
  value: string;
  label: string;
}

export interface SelectProps extends FieldProps {
  value: string;
  onValueChange: (value: string) => void;
  options: Option[];
  /** Empty first option, e.g. "Choose a service". */
  placeholder?: string;
}
export const Select = (p: SelectProps): void => {
  const messageId = rememberId("field");
  FieldFrame(p, messageId, () => {
    Box({ modifier: Modifier.fillMaxWidth(), contentAlignment: Alignment.CenterEnd }, () => SelectControl(p, messageId));
  });
};

const SelectControl = (p: SelectProps, messageId: string): void => {
  Element("select", {
    modifier: fieldLook(Boolean(p.error)).padding({ right: 40 }).css({ appearance: "none", cursor: "pointer" }),
    value: p.value,
    attrs: { name: p.name, required: p.required, disabled: p.enabled === false, ...fieldAria(p, messageId) },
    on: { change: (e) => p.onValueChange(e.currentTarget.value) },
  }, () => {
    if (p.placeholder) Element("option", { attrs: { value: "" }, text: p.placeholder });
    for (const o of p.options) key(o.value, () => Element("option", { attrs: { value: o.value }, text: o.label }));
  });
  Icon("M6 9l6 6 6-6", { size: 18, modifier: Modifier.margin({ right: 12 }).css({ "pointer-events": "none" }) });
};

export const choiceRow = Modifier
  .css({ display: "inline-flex", "align-items": "center", gap: "10px", cursor: "pointer" })
  .heightIn({ min: touchSize(32) });
export const choiceInput = Modifier.size(18).margin(0).css({ "accent-color": Colors.primary, "flex-shrink": "0" });

export interface CheckboxProps extends WithModifier {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
  enabled?: boolean;
  name?: string;
}
export const Checkbox = (p: CheckboxProps): void => {
  useTouchCss();
  Element("label", { modifier: choiceRow.then(p.modifier) }, () => {
    Element("input", {
      modifier: choiceInput,
      checked: p.checked,
      attrs: { type: "checkbox", name: p.name, disabled: p.enabled === false, "aria-label": p.hideLabel ? p.label : null },
      on: { change: (e) => p.onCheckedChange(e.currentTarget.checked) },
    });
    if (!p.hideLabel) Text(p.label);
  });
};

export interface RadioGroupProps extends WithModifier {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: Option[];
  enabled?: boolean;
}
export const RadioGroup = (p: RadioGroupProps): void => {
  useTouchCss();
  const name = rememberId("radio");
  Element("fieldset", { modifier: p.modifier, attrs: { disabled: p.enabled === false } }, () => {
    Text(p.label, { as: "legend", style: Typography.label, modifier: Modifier.padding({ bottom: 6 }) });
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(16) }, () => {
      for (const o of p.options) {
        key(o.value, () => Element("label", { modifier: choiceRow }, () => {
          Element("input", {
            modifier: choiceInput,
            checked: o.value === p.value,
            attrs: { type: "radio", name, value: o.value },
            on: { change: () => p.onValueChange(o.value) },
          });
          Text(o.label);
        }));
      }
    });
  });
};

export interface SwitchProps extends WithModifier {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
  enabled?: boolean;
}
export const Switch = (p: SwitchProps): void => {
  useTouchCss();
  const enabled = p.enabled !== false;
  Element("button", {
    modifier: Modifier
      .css({ display: "inline-flex", "align-items": "center", gap: "10px", border: "0", background: "none", padding: "0" })
      .css({ cursor: enabled ? "pointer" : "not-allowed" })
      .heightIn({ min: touchSize(32) })
      .then(p.modifier),
    attrs: {
      type: "button", role: "switch", "aria-checked": String(p.checked), "aria-label": p.hideLabel ? p.label : null, disabled: !enabled,
    },
    on: { click: () => p.onCheckedChange(!p.checked) },
  }, () => {
    const track = p.checked ? Colors.primary : Colors.controlOutline;
    Element("span", {
      modifier: Modifier.css({ display: "block" }).width(44).height(24).padding(3).borderRadius(12).background(track).transition("background 150ms ease")
        .then(forcedShape(p.checked ? "fill" : "rest")),
    }, () => {
      Element("span", {
        modifier: Modifier.css({ display: "block" }).size(18).borderRadius(9).background(Colors.surface)
          .offset(p.checked ? 20 : 0, 0).transition("translate 150ms ease").then(forcedShape("knob")),
      });
    });
    if (!p.hideLabel) Text(p.label);
  });
};

export interface SliderProps extends WithModifier {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** The value shown and read aloud, e.g. "40 mm/h". */
  valueText?: string;
  enabled?: boolean;
}
export const Slider = (p: SliderProps): void => {
  const valueText = p.valueText ?? String(p.value);
  Column({ as: "label", modifier: Modifier.fillMaxWidth().then(p.modifier), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
      Text(p.label, { style: Typography.label });
      Text(valueText, { style: Typography.label, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
    });
    Element("input", {
      modifier: Modifier.fillMaxWidth().height(28).css({ "accent-color": Colors.primary, margin: "0", cursor: "pointer" }),
      attrs: {
        type: "range", min: p.min ?? 0, max: p.max ?? 100, step: p.step ?? 1, disabled: p.enabled === false,
        "aria-label": p.label, "aria-valuetext": valueText,
      },
      value: String(p.value),
      on: { input: (e) => p.onValueChange(Number(e.currentTarget.value)) },
    });
  });
};
