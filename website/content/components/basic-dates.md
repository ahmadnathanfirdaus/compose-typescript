---
title: Basic calendars and clocks
description: Choosing dates and times without a look. A calendar for one day, several, or a range, a clock, and fields that read what people type.
components: BasicCalendar, BasicTimePicker, BasicTimeInput, BasicTimeDial, BasicTimeList, BasicDateField, BasicTimeField, BasicDateTimeField, BasicPickerInput
---
These come from `compose-typescript/date`, next to the functions for [calculating with dates](/docs/dates). An app that only calculates does not download them. For the ready ones, see [date pickers](ui:/components/date-picker) and [time pickers](ui:/components/time-picker) of Compose UI.

## A calendar

::example basic-dates/calendar

`selection` says what can be chosen:

| For | Selection |
|---|---|
| One date | `rememberDateSelection({ value, onValueChange })` |
| Several dates | `rememberMultipleDateSelection({ values, onValuesChange, maxCount })` |
| A first and a last day | `rememberDateRangeSelection({ value, onValueChange, presets })` |

The first and the last one also take a `state`, from `rememberDatePickerState()` or `rememberDateRangePickerState()`. `presets` come back as buttons to draw.

The arrow keys go through days and weeks, Page Up and Page Down through months, and with Shift through years. Home and End are for the week. The button with the month opens a list of years, and then one of months.

`dayModifier` draws each day. `header` draws what is above them, and gets the buttons with their names: `BasicButton(next, () => Icon(ARROW))`.

In a style sheet, use the attributes of the cells: `aria-selected`, `aria-current="date"`, and `aria-disabled`. `data-k-look` has the words `selected`, `start`, `between`, `end`, and `preview`. The number has `data-k-day`.

## A clock

::example basic-dates/time

Digits go on to the minutes by themselves, and "7" alone means seven o'clock. A time outside of `min` and `max` becomes the nearest one. Keep the hours before the minutes in every language, with `direction: ltr`.

`BasicTimeList` shows the hours, the minutes, or AM and PM as a list to scroll, which begins at what is chosen. Put them next to each other, and say how high they are:

```ts
const Starts = () => BasicTimePicker({ label: "Starts at" }, ({ isHour12 }) => {
  const list = Modifier.width(64).height(200);
  Row({ modifier: Modifier.css({ direction: "ltr" }) }, () => {
    BasicTimeList({ part: "hour", modifier: list });
    BasicTimeList({ part: "minute", minuteStep: 15, modifier: list });
    if (isHour12) BasicTimeList({ part: "dayPeriod", modifier: list });
  });
});
```

Each list is one stop for Tab, and the arrow keys move in it. `choiceModifier` is for every choice, with `.selected()` and `.disabled()` for its states.

`BasicTimeDial` is a slider with a hand to drag. `hand` draws one of your own, and says where it ends.

## A field that opens them

`BasicDateField` reads a date in the order of the language, also when it is pasted. It has no element of its own: you draw the input, the button, the message, and what opens.

```ts
const Birthday = () => {
  const birthday = remember(() => mutableStateOf<LocalDate | null>(null));
  BasicDateField({
    name: "birthday", value: birthday.value, onValueChange: (date) => { birthday.value = date; },
    picker: (field) => BasicPopup({ expanded: field.isOpen, onDismissRequest: field.close, label: "Birthday", anchor: field.anchor }, () => {
      BasicCalendar({ label: "Birthday", selection: rememberDateFieldSelection(field), today: field.today, autofocus: true });
    }),
  }, (field) => {
    BasicPickerInput({ label: "Birthday" });
    BasicButton(field.button, () => BasicText("Open"));
    if (field.problem) BasicText(field.problem, { as: "p" });
  });
};
```

- An error only shows once people leave the field, and goes away as soon as it is solved.
- Without JavaScript it is the date field of the browser, on the same element.
- `field.opensFrom` is `"bottom"` on small screens. A sheet has more room there than a popup.
- With a label on the screen, pass `field: rememberField({ label })` to `BasicPickerInput`.

`BasicTimeField` is the same for a time. Its picker calls `field.choose(time)` and closes with `field.close()`.

`BasicDateTimeField` reads both from one field, such as "12/26/2026, 7:30 PM". Its value is "2026-12-26T19:30". In the picker, `rememberDateTimeHalves()` makes one value of what a calendar and a clock choose:

```ts
const Meeting = () => {
  const start = remember(() => mutableStateOf<LocalDateTime | null>(null));
  BasicDateTimeField({
    value: start.value, onValueChange: (next) => { start.value = next; },
    picker: (field) => BasicPopup({ expanded: field.isOpen, onDismissRequest: field.close, label: "Meeting", anchor: field.anchor }, () => {
      const { date, time } = rememberDateTimeHalves({ value: field.value, onValueChange: (next) => field.choose(next) });
      BasicCalendar({ label: "Day", selection: rememberDateSelection({ value: date.value, onValueChange: date.onValueChange }), min: date.min, max: date.max });
      BasicTimePicker({ label: "Time", value: time.value, onValueChange: time.onValueChange, min: time.min, max: time.max }, () => Row(() => {
        BasicTimeInput({ part: "hour" });
        BasicTimeInput({ part: "minute" });
      }));
    }),
  }, (field) => {
    BasicPickerInput({ label: "Meeting" });
    BasicButton(field.button, () => BasicText("Open"));
  });
};
```

## Words

The names of months and days come from the browser. The others come from you, through `labels` or `LocalDateLabels`. While you develop, a message says which ones are missing. For a component of your own that needs some of them, `rememberDateLabels("ShopCalendar", p.labels, ["confirm"])` puts both together and gives the same message.

## Options

::components
