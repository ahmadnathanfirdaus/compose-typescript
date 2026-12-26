import { Element, Modifier, mutableStateOf, remember } from "../../framework.ts";
import { BasicTimeField, BasicTimePicker, type TimeFieldBehavior, type TimeFieldScope } from "../../date/index.ts";
import { Divider } from "../divider/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { lookFor } from "../look/customize.ts";
import { dateWords } from "./date-words.ts";
import { DigitalView, type MultiSectionDigitalClockDefaults } from "./digital-clock.ts";
import { ActionBar, enterAccepts, pickerBox, PickerOverlay } from "./picker-overlay.ts";
import { CLOCK, PickerTextField, type PickerFieldDefaults, type PickerFieldOptions } from "./picker-text-field.ts";
import { PickersToolbar, ToolbarTime, type PickersToolbarDefaults } from "./pickers-toolbar.ts";
import { clockBox, ClockView, type TimeClockDefaults } from "./time-clock.ts";

/** What the clocks in a picker look like: the lists next to the field, and the face on a phone. */
export interface WithClockLook {
  /** What the lists next to the field look like. */
  digitalClock?: MultiSectionDigitalClockDefaults;
  /** What the clock on a phone looks like. */
  clock?: TimeClockDefaults;
  /** What is above the clock on a phone. */
  toolbar?: PickersToolbarDefaults;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { timePicker: PickerFieldDefaults }
}
export interface TimePickerProps extends PickerFieldOptions, Omit<TimeFieldBehavior, keyof PickerFieldOptions>, WithClockLook {}

/**
 * A time that people type the way they write it, "19:30" or "7:30 pm", or choose: from lists next to the field, and on phones from a clock
 * in a dialog:
 *
 *   TimePicker({ label: "Starts at", value: time.value, onValueChange: (next) => { time.value = next; }, minuteStep: 15 });
 */
export const TimePicker = (props: TimePickerProps): void => {
  const p: TimePickerProps = { ...props, ...lookFor("timePicker", props) };
  BasicTimeField({
    ...p, placeholder: p.placeholder || " ", enabled: isEnabledHere(p.enabled), labels: dateWords(p.labels), invalid: p.invalid || Boolean(p.error),
    picker: (field) => PickerOverlay(field, p.label, { popup: () => TimePopup(p, field), dialog: () => TimeDialog(p, field) }),
  }, (field) => PickerTextField(p, field, CLOCK));
};

const TimePopup = (p: TimePickerProps, field: TimeFieldScope): void => {
  // What is chosen counts at once, and can still be taken back.
  const before = remember(() => ({ value: field.value }));
  const { min, max, minuteStep, hour12, locale } = p;
  const look = lookFor("multiSectionDigitalClock", p.digitalClock ?? {});
  BasicTimePicker({ label: p.label, labels: field.labels, min, max, minuteStep, hour12, locale, value: field.value, onValueChange: (time) => field.choose(time) }, (time) => {
    DigitalView(time, 232, look);
    Divider({ modifier: Modifier.css({ width: "100%" }) });
    ActionBar({ labels: field.labels, onCancel: () => field.choose(before.value, true), onConfirm: field.close });
  });
};

const TimeDialog = (p: TimePickerProps, field: TimeFieldScope): void => {
  const draft = remember(() => mutableStateOf(field.value));
  const { min, max, minuteStep, hour12, locale } = p;
  const accept = draft.value && (() => field.choose(draft.value, true));
  BasicTimePicker({
    label: p.label, labels: field.labels, min, max, minuteStep, hour12, locale, dial: true, value: draft.value, onValueChange: (time) => { draft.value = time; }, modifier: pickerBox().then(enterAccepts(accept)),
  }, (time) => {
    PickersToolbar(p.label, p.toolbar, (look) => ToolbarTime(time, look));
    Element("div", { modifier: clockBox }, () => ClockView(time, { ...lookFor("timeClock", p.clock ?? {}), hidesPeriod: true }));
    ActionBar({ labels: field.labels, onCancel: field.close, onConfirm: accept });
  });
};
