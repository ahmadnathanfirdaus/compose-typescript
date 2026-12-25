import { remember } from "../../runtime/remember.ts";
import { LocalLocale } from "../../i18n/locale.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Button } from "../../ui/button/button.ts";
import { Column, Row } from "../../ui/layout/flex.ts";
import { centered } from "../../ui/overlay/dialog.ts";
import { ModalSurface, type ModalProps } from "../../ui/overlay/modal-surface.ts";
import { Text } from "../../ui/text/text.ts";
import { formatDate } from "../format-date.ts";
import { rememberDateLabels } from "../labels.ts";
import type { LocalDate } from "../local-date.ts";
import { DatePickerState } from "../picker-state.ts";
import { rememberToday } from "../today.ts";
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
  const locale = p.locale ?? LocalLocale.current;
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
