import { BasicDialog, rememberLocale, remember, Alignment, Arrangement, Modifier, Column, Row } from "../../../framework.ts";
import type { ModalProps } from "../../../building-blocks/index.ts";
import { formatDate, DatePickerState, rememberDateLabels, rememberToday, type CalendarOptions, type LocalDate } from "../../../date/index.ts";
import { lookFor, type Look } from "../../look/customize.ts";
import { Colors, Spacing, Typography } from "../../theme/theme.ts";
import { Button } from "../../button/button.ts";
import { inTheMiddle, modalOf } from "../../overlay/dialog.ts";
import { Text } from "../../text/text.ts";
import { Calendar, type CalendarColors, type CalendarParts } from "./calendar.ts";

/** `shape`, `contentPadding`, and the color `container` are for the dialog, and everything else for the calendar in it. */
export interface DatePickerDialogLook extends Look<CalendarColors, CalendarParts | "scrim" | "heading" | "actions"> {}
declare module "../../look/customize.ts" {
  interface ComponentLooks { datePickerDialog: DatePickerDialogLook }
}

export interface DatePickerDialogProps extends CalendarOptions, ModalProps, DatePickerDialogLook {
  /** What the date is for, e.g. "Birthday". Shown above the calendar. */
  label: string;
  /** The date to begin with. */
  value?: LocalDate | null;
  /** The month to begin with when there is no value. */
  initialMonth?: LocalDate;
  today?: LocalDate;
  /** Set `open` to false here too. */
  onConfirm: (date: LocalDate) => void;
}

/** Asks for a date. Nothing changes until the button that confirms is pressed. */
export const DatePickerDialog = (props: DatePickerDialogProps): void => {
  const p: DatePickerDialogProps = { ...props, ...lookFor("datePickerDialog", props) };
  const today = p.today ?? rememberToday(p.timeZone).value;
  const { shape, contentPadding = Spacing.medium, colors, parts, modifier } = p;
  const dialog = inTheMiddle({ shape, contentPadding, modifier, colors: { container: colors?.container }, parts: { scrim: parts?.scrim } }, "min(376px, calc(100vw - 32px))");
  BasicDialog({ ...modalOf(p), label: p.label, ...dialog }, () => DialogContent({ ...p, today }));
};

const DialogContent = (p: Omit<DatePickerDialogProps, "today"> & { today: LocalDate | null }): void => {
  const labels = rememberDateLabels("DatePickerDialog", p.labels, ["confirm", "cancel"]);
  const locale = p.locale ?? rememberLocale();
  const state = remember(() => new DatePickerState({ initialDate: p.value, initialMonth: p.initialMonth }));
  const date = state.selectedDate;
  const { parts = {}, value: _, initialMonth: __, onConfirm, onDismissRequest, ...calendar } = p;
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8), horizontalAlignment: Alignment.CenterHorizontally }, () => {
    Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 12, top: 8 }).overrideWith(parts.heading) }, () => {
      Text(p.label, { as: "h2", style: Typography.label, color: Colors.muted });
      Text(date ? formatDate(date, locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "–", {
        style: Typography.headlineSmall, modifier: Modifier.attr("aria-live", "polite"),
      });
    });
    Calendar({
      ...calendar, parts, modifier: undefined, component: "DatePickerDialog", autofocus: true, isBare: true,
      selection: { display: state, marks: { selected: date ? [date] : [] }, isMultiple: false, onPick: (picked) => state.select(picked) },
    });
    Row({ modifier: Modifier.fillMaxWidth().overrideWith(parts.actions), horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End) }, () => {
      Button({ variant: "text", onClick: onDismissRequest }, () => Text(labels.cancel));
      Button({ enabled: date !== null, onClick: () => { if (date) onConfirm(date); } }, () => Text(labels.confirm));
    });
  });
};
