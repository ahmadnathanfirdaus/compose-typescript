import { Arrangement, Box, Modifier, Column } from "../../../framework.ts";
import { BasicTimeField, rememberDateLabels, type TimeFieldBehavior, type TimeFieldScope } from "../../../date/index.ts";
import { Button } from "../../button/button.ts";
import { Text } from "../../text/text.ts";
import type { FieldLook } from "../../form/field-look.ts";
import { lookFor } from "../../look/customize.ts";
import { CLOCK_ICON, TimePicker, type TimePickerLook } from "../time/time-picker.ts";
import { PickerFieldFrame, type PickerFieldOptions } from "./picker-field.ts";
import { PickerOverlay } from "./picker-overlay.ts";

declare module "../../look/customize.ts" {
  interface ComponentLooks { timePickerField: FieldLook }
}

export interface TimePickerFieldProps extends PickerFieldOptions, Omit<TimeFieldBehavior, keyof PickerFieldOptions> {
  /** Whether the picker has a dial. By default only when it opens from the bottom of a phone. */
  dial?: boolean;
  /** The look of the picker that opens. `shape`, `colors`, and so on are those of the field. */
  picker?: TimePickerLook;
}

// A popup is as wide as its content, and the dial has no width of its own.
const content = Modifier.fillMaxWidth().widthIn({ min: "min(280px, calc(100vw - 42px))" }).padding({ vertical: 4 });

/** A time that can be typed the way people write it, "19:30", "19.30", or "7:30 pm", or chosen with a picker. */
export const TimePickerField = (props: TimePickerFieldProps): void => {
  const p: TimePickerFieldProps = { ...props, ...lookFor("timePickerField", props) };
  const labels = rememberDateLabels("TimePickerField", p.labels, ["openClock", "confirm", "problem"]);
  const { picker: _, dial: __, modifier, ...behavior } = p;
  Box({ modifier: Modifier.fillMaxWidth().overrideWith(modifier) }, () => {
    BasicTimeField({ ...behavior, labels, picker: (field) => PickerOverlay(field, p.label, () => FieldClock(p, field)) }, (field) => PickerFieldFrame(p, field, CLOCK_ICON));
  });
};

const FieldClock = (p: TimePickerFieldProps, field: TimeFieldScope): void => {
  const { min, max, minuteStep, hour12, locale, labels } = p;
  Column({ modifier: content.then(field.enterCloses), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    TimePicker({
      ...p.picker, label: p.label, value: field.value, min, max, minuteStep, hour12, locale, labels, dial: p.dial ?? field.opensFrom === "bottom",
      modifier: Modifier.fillMaxWidth(), onValueChange: (time) => field.choose(time),
    });
    Button({ onClick: field.close, modifier: Modifier.fillMaxWidth() }, () => Text(field.labels.confirm));
  });
};
