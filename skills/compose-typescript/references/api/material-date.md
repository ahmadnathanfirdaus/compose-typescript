# compose-typescript/material/date

## Composables

```text
DateCalendar(p)
DateCalendar p: contentDescription: string; state?: DatePickerState; selection?: CalendarSelection; name?: string; enabled?: boolean; today?: LocalDate | null; autofocus?: boolean; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean; showOutsideDates?: boolean
DateCalendar p: timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"; labels?: Partial<DateLabels>
DateCalendar p: min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; modifier?; weekdayStyle?: "long" | "narrow" | "short"; yearsPerRow?: 3 | 4; monthsPerRow?: 3 | 4; reduceAnimations?: boolean; shape?; textStyle?; contentPadding?
DateCalendar p: colors?: { container?, content?, selected?, selectedContent?, today?, weekDay? }; parts?: { calendarHeader?, choice?, day?, nextIconButton?, previousIconButton?, switchViewButton?, weekDayLabel? }; value?: LocalDate | null; onValueChange?: (date: LocalDate) => void
DatePicker(props)
DatePicker props: label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"
DatePicker props: size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; startAdornment?: string | Content; endAdornment?: string | Content
DatePicker props: parts?: { endAdornment?, field?, helperText?, input?, label?, openPickerButton?, outline?, startAdornment? }; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean
DatePicker props: invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean; showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void
DatePicker props: dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"; labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate
DatePicker props: isSelectable?: (date: LocalDate) => boolean; state?: DatePickerState; value?: LocalDate | null; onValueChange?: (date: LocalDate | null) => void; format?: DateFormat; initialMonth?: LocalDate; today?: LocalDate; calendar?: DateCalendarDefaults; toolbar?: PickersToolbarDefaults
DateRangeCalendar(p)
DateRangeCalendar p: contentDescription: string; startName?: string; endName?: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected?, selectedContent?, today?, weekDay? }
DateRangeCalendar p: parts?: { calendarHeader?, choice?, day?, nextIconButton?, previousIconButton?, switchViewButton?, weekDayLabel? }; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean
DateRangeCalendar p: showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number
DateRangeCalendar p: initialView?: "days" | "years"; labels?: Partial<DateLabels>; weekdayStyle?: "long" | "narrow" | "short"; yearsPerRow?: 3 | 4; monthsPerRow?: 3 | 4; reduceAnimations?: boolean; enabled?: boolean; autofocus?: boolean; state?: DateRangePickerState; value?: DateRange
DateRangeCalendar p: onValueChange?: (range: DateRange) => void; presets?: readonly DateRangePreset[]; allowGaps?: boolean; today?: LocalDate; calendars?: 1 | 2
DateRangePicker(props)
DateRangePicker props: label: string; value?: DateRange; onValueChange?: (range: DateRange) => void; startLabel?: string; endLabel?: string; startName?: string; endName?: string; modifier?; shape?; textStyle?; contentPadding?
DateRangePicker props: colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; parts?: { endAdornment?, field?, helperText?, input?, label?, openPickerButton?, outline?, startAdornment? }; placeholder?: string; autocomplete?: string
DateRangePicker props: inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"
DateRangePicker props: color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean
DateRangePicker props: showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number
DateRangePicker props: initialView?: "days" | "years"; labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; format?: DateFormat; initialMonth?: LocalDate; today?: LocalDate; calendars?: 1 | 2; presets?: readonly DateRangePreset[]
DateRangePicker props: allowGaps?: boolean; calendar?: DateCalendarDefaults; toolbar?: PickersToolbarDefaults
DateTimePicker(props)
DateTimePicker props: label: string; min?: LocalDateTime; max?: LocalDateTime; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; error?: string | null; helperText?: string; animationSpec?
DateTimePicker props: variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean
DateTimePicker props: startAdornment?: string | Content; endAdornment?: string | Content; parts?: { endAdornment?, field?, helperText?, input?, label?, openPickerButton?, outline?, startAdornment? }; name?: string; placeholder?: string; autocomplete?: string
DateTimePicker props: inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; isSelectable?: (date: LocalDate) => boolean; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7
DateTimePicker props: showWeekNumbers?: boolean; showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number
DateTimePicker props: initialView?: "days" | "years"; labels?: Partial<DateLabels>; value?: LocalDateTime | null; onValueChange?: (value: LocalDateTime | null) => void; minuteStep?: number; hour12?: boolean; format?: DateFormat; today?: LocalDate; calendar?: DateCalendarDefaults
DateTimePicker props: toolbar?: PickersToolbarDefaults; digitalClock?: MultiSectionDigitalClockDefaults; clock?: TimeClockDefaults
MultiSectionDigitalClock(props)
MultiSectionDigitalClock props: contentDescription: string; min?: LocalTime; max?: LocalTime; minuteStep?: number; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; enabled?: boolean
MultiSectionDigitalClock props: name?: string; modifier?; timeStep?: number; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected?, selectedContent? }; parts?: { item?, section? }
StaticDatePicker(p)
StaticDatePicker p: label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected?, selectedContent?, today?, weekDay? }; parts?: { calendarHeader?, choice?, day?, nextIconButton?, previousIconButton?, switchViewButton?, weekDayLabel? }; min?: LocalDate
StaticDatePicker p: max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean; showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void
StaticDatePicker p: dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"; labels?: Partial<DateLabels>; value?: LocalDate | null
StaticDatePicker p: onValueChange?: (date: LocalDate) => void; weekdayStyle?: "long" | "narrow" | "short"; yearsPerRow?: 3 | 4; monthsPerRow?: 3 | 4; reduceAnimations?: boolean; enabled?: boolean; today?: LocalDate | null; autofocus?: boolean; state?: DatePickerState; name?: string
StaticDatePicker p: toolbar?: PickersToolbarDefaults
StaticTimePicker(props)
StaticTimePicker props: label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { clock?, container?, content?, selected?, selectedContent? }; parts?: { ampmButton?, arrowSwitcher?, clock?, number?, pin?, pointer?, thumb? }; min?: LocalTime; max?: LocalTime; minuteStep?: number
StaticTimePicker props: locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; enabled?: boolean; name?: string; hideViewSwitcher?: boolean; toolbar?: PickersToolbarDefaults
TimeClock(props)
TimeClock props: contentDescription: string; min?: LocalTime; max?: LocalTime; minuteStep?: number; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; enabled?: boolean; name?: string
TimeClock props: modifier?; hideViewSwitcher?: boolean; shape?; textStyle?; contentPadding?; colors?: { clock?, container?, content?, selected?, selectedContent? }; parts?: { ampmButton?, arrowSwitcher?, clock?, number?, pin?, pointer?, thumb? }
TimePicker(props)
TimePicker props: label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"
TimePicker props: size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; startAdornment?: string | Content; endAdornment?: string | Content
TimePicker props: parts?: { endAdornment?, field?, helperText?, input?, label?, openPickerButton?, outline?, startAdornment? }; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean
TimePicker props: invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; min?: LocalTime; max?: LocalTime; minuteStep?: number; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; state?: TimePickerState; value?: LocalTime | null
TimePicker props: onValueChange?: (time: LocalTime | null) => void; digitalClock?: MultiSectionDigitalClockDefaults; clock?: TimeClockDefaults; toolbar?: PickersToolbarDefaults
```

## Types

```text
type DateCalendarColors = "container" | "content" | "weekDay" | "selected" | "selectedContent" | "today"
type DateCalendarDefaults: weekdayStyle?: "long" | "narrow" | "short"; yearsPerRow?: 3 | 4; monthsPerRow?: 3 | 4; reduceAnimations?: boolean; shape?; textStyle?; contentPadding?; colors?: { container?, content?, selected?, selectedContent?, today?, weekDay? }
type DateCalendarDefaults: parts?: { calendarHeader?, choice?, day?, nextIconButton?, previousIconButton?, switchViewButton?, weekDayLabel? }
type DateCalendarParts = "calendarHeader" | "switchViewButton" | "previousIconButton" | "nextIconButton" | "weekDayLabel" | "day" | "choice"
type DateRangeOptions: calendars?: 1 | 2; presets?: readonly DateRangePreset[]; allowGaps?: boolean
type MultiSectionDigitalClockDefaults: timeStep?: number; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, selected?, selectedContent? }; parts?: { item?, section? }
type PickerFieldDefaults: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; parts?: { endAdornment?, field?, helperText?, input?, label?, openPickerButton?, outline?, startAdornment? }
type PickerFieldDefaults: variant?: "filled" | "outlined" | "standard"; size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean
type PickerFieldOptions: label: string; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, focused?, helperText?, icon?, label? }; error?: string | null; helperText?: string; animationSpec?; variant?: "filled" | "outlined" | "standard"
type PickerFieldOptions: size?: "medium" | "small"; color?: "error" | "info" | "primary" | "secondary" | "success" | "warning"; margin?: "none" | "dense" | "normal"; fullWidth?: boolean; disableUnderline?: boolean; hiddenLabel?: boolean; startAdornment?: string | Content
type PickerFieldOptions: endAdornment?: string | Content; parts?: { endAdornment?, field?, helperText?, input?, label?, openPickerButton?, outline?, startAdornment? }; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean
type PickerFieldOptions: required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void
type PickersToolbarDefaults: shape?; textStyle?; contentPadding?; colors?: { container?, content?, quiet?, title? }; parts?: { ampmButton?, content?, digits?, title? }
type TimeClockColors = "container" | "content" | "clock" | "selected" | "selectedContent"
type TimeClockDefaults: hideViewSwitcher?: boolean; shape?; textStyle?; contentPadding?; colors?: { clock?, container?, content?, selected?, selectedContent? }; parts?: { ampmButton?, arrowSwitcher?, clock?, number?, pin?, pointer?, thumb? }
type TimeClockParts = "clock" | "pin" | "pointer" | "thumb" | "number" | "arrowSwitcher" | "ampmButton"
type WithCalendarLook: calendar?: DateCalendarDefaults; toolbar?: PickersToolbarDefaults
type WithClockLook: digitalClock?: MultiSectionDigitalClockDefaults; clock?: TimeClockDefaults; toolbar?: PickersToolbarDefaults
```

Types of options that are written out above: DateCalendarProps, DatePickerProps, DateRangeCalendarProps, DateRangePickerProps, DateTimePickerProps, MultiSectionDigitalClockProps, StaticDatePickerProps, StaticTimePickerProps, TimeClockProps, TimePickerProps
