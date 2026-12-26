import { rememberLocale, remember, Alignment, Arrangement, Modifier, Column, Row } from "../../../framework.ts";
import { ModalSurface, type ModalProps } from "../../../building-blocks/index.ts";
import { formatDate, DatePickerState, rememberToday, type LocalDate } from "../../../date/index.ts";
import { Colors, Typography } from "../../theme/theme.ts";
import { Button } from "../../button/button.ts";
import { centered } from "../../overlay/dialog.ts";
import { Text } from "../../text/text.ts";
import { rememberDateLabels } from "../labels.ts";
import { Calendar, type CalendarOptions } from "./calendar.ts";

export interface DatePickerDialogProps extends CalendarOptions, ModalProps {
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

const panel = centered.panel.css({ width: "min(376px, calc(100vw - 32px))" });
const surface = Modifier.background(Colors.surface).padding(12).borderRadius(12);

/** Asks for a date. Nothing changes until the button that confirms is pressed. */
export const DatePickerDialog = (p: DatePickerDialogProps): void => {
  const today = p.today ?? rememberToday(p.timeZone).value;
  ModalSurface(p, { ...centered, panel, surface, aria: { "aria-label": p.label } }, () => DialogContent({ ...p, today }));
};

const DialogContent = (p: Omit<DatePickerDialogProps, "today"> & { today: LocalDate | null }): void => {
  const labels = rememberDateLabels("DatePickerDialog", p.labels, ["confirm", "cancel"]);
  const locale = p.locale ?? rememberLocale();
  const state = remember(() => new DatePickerState({ initialDate: p.value, initialMonth: p.initialMonth }));
  const date = state.selectedDate;
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8), horizontalAlignment: Alignment.CenterHorizontally }, () => {
    Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 12, top: 8 }) }, () => {
      Text(p.label, { as: "h2", style: Typography.label, color: Colors.muted });
      Text(date ? formatDate(date, locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "–", {
        style: Typography.headlineSmall, modifier: Modifier.attr("aria-live", "polite"),
      });
    });
    Calendar({
      ...p, modifier: undefined, component: "DatePickerDialog", display: state, marks: { selected: date ? [date] : [] }, autofocus: true,
      onPick: (picked) => state.select(picked),
    });
    Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End) }, () => {
      Button({ variant: "text", onClick: p.onDismissRequest }, () => Text(labels.cancel));
      Button({ enabled: date !== null, onClick: () => { if (date) p.onConfirm(date); } }, () => Text(labels.confirm));
    });
  });
};
