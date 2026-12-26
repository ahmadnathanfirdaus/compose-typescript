# compose-typescript/ui/date

## Composables

```text
DatePicker(p)
DatePicker p: label: string; state?: DatePickerState; value?: LocalDate | null; onValueChange?: (date: LocalDate) => void; name?: string; enabled?: boolean; today?: LocalDate; autofocus?: boolean; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean
DatePicker p: showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"
DatePicker p: labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, edge?, label?, range?, selected?, selectedContent? }
DatePicker p: parts?: { arrow?, choice?, day?, title?, weekday? }
DatePickerDialog(props)
DatePickerDialog props: label: string; onConfirm: (date: LocalDate) => void; open: boolean; onDismissRequest: () => void; value?: LocalDate | null; initialMonth?: LocalDate; today?: LocalDate; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean
DatePickerDialog props: showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number
DatePickerDialog props: initialView?: "days" | "years"; labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; dismissOnClickOutside?: boolean; closeOnBack?: boolean; modifier?; shape?; textStyle?; contentPadding?
DatePickerDialog props: colors?: { container?, content?, edge?, label?, range?, selected?, selectedContent? }; parts?: { actions?, arrow?, choice?, day?, heading?, scrim?, title?, weekday? }
DatePickerField(props)
DatePickerField props: label: string; picker?: CalendarLook; variant?: "filled" | "outlined"; modifier?; animationSpec?; hideLabel?: boolean; supportingText?: string; error?: string | null; shape?; textStyle?; contentPadding?
DatePickerField props: colors?: { border?, container?, content?, error?, icon?, label?, message? }; parts?: { counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"
DatePickerField props: autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean; showOutsideDates?: boolean; timeZone?: string
DatePickerField props: dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"; labels?: Partial<DateLabels>
DatePickerField props: min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; state?: DatePickerState; value?: LocalDate | null; onValueChange?: (date: LocalDate | null) => void; format?: DateFormat; initialMonth?: LocalDate; today?: LocalDate
DateRangePicker(p)
DateRangePicker p: label: string; state?: DateRangePickerState; value?: DateRange; onValueChange?: (range: DateRange) => void; months?: 1 | 2; presets?: readonly DateRangePreset[]; allowGaps?: boolean; startName?: string; endName?: string; enabled?: boolean; today?: LocalDate; autofocus?: boolean
DateRangePicker p: locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean; showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined
DateRangePicker p: dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"; labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; modifier?; shape?; textStyle?
DateRangePicker p: contentPadding?; colors?: { container?, content?, edge?, label?, range?, selected?, selectedContent? }; parts?: { arrow?, choice?, day?, title?, weekday? }
DateTimePickerField(props)
DateTimePickerField props: label: string; minuteStep?: number; dial?: boolean; format?: DateFormat; showTimeZone?: boolean; name?: string; hideLabel?: boolean; supportingText?: string; error?: string | null; required?: boolean; enabled?: boolean; modifier?; animationSpec?; shape?; textStyle?
DateTimePickerField props: contentPadding?; colors?: { border?, container?, content?, error?, icon?, label?, message? }; parts?: { counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }; value?: LocalDateTime | null; onValueChange?: (value: LocalDateTime | null) => void
DateTimePickerField props: min?: LocalDateTime; max?: LocalDateTime; hour12?: boolean; today?: LocalDate; locale?: string; labels?: Partial<DateLabels>; timeZone?: string; onProblemChange?: (problem: DateProblem | null) => void; isSelectable?: (date: LocalDate) => boolean
DateTimePickerField props: firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean; showOutsideDates?: boolean; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined
DateTimePickerField props: dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"
MultipleDatePicker(p)
MultipleDatePicker p: values: readonly LocalDate[]; onValuesChange: (dates: LocalDate[]) => void; label: string; maxCount?: number; name?: string; enabled?: boolean; today?: LocalDate; autofocus?: boolean; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean
MultipleDatePicker p: showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number
MultipleDatePicker p: initialView?: "days" | "years"; labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, edge?, label?, range?, selected?, selectedContent? }
MultipleDatePicker p: parts?: { arrow?, choice?, day?, title?, weekday? }
TimePicker(props)
TimePicker props: label: string; state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; dial?: boolean; enabled?: boolean; name?: string; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; min?: LocalTime; max?: LocalTime
TimePicker props: minuteStep?: number; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, handle?, selected?, selectedContent?, track? }; parts?: { dial?, field?, handle?, number?, separator? }
TimePickerField(props)
TimePickerField props: label: string; dial?: boolean; picker?: TimePickerLook; variant?: "filled" | "outlined"; modifier?; animationSpec?; hideLabel?: boolean; supportingText?: string; error?: string | null; shape?; textStyle?; contentPadding?
TimePickerField props: colors?: { border?, container?, content?, error?, icon?, label?, message? }; parts?: { counter?, field?, icon?, input?, label?, message?, prefix?, suffix? }; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"
TimePickerField props: autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; min?: LocalTime; max?: LocalTime; minuteStep?: number; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>
TimePickerField props: state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void
```

## Types

```text
type CalendarColors = "container" | "content" | "label" | "selected" | "selectedContent" | "edge" | "range"
type CalendarLook: shape?; textStyle?; contentPadding?; colors?: { container?, content?, edge?, label?, range?, selected?, selectedContent? }; parts?: { arrow?, choice?, day?, title?, weekday? }
type CalendarParts = "title" | "arrow" | "weekday" | "day" | "choice"
type TimePickerColors = "container" | "content" | "border" | "selected" | "selectedContent" | "track" | "handle"
type TimePickerParts = "field" | "separator" | "dial" | "handle" | "number"
```

Types of options that are written out above: DatePickerDialogLook, DatePickerDialogProps, DatePickerFieldProps, DatePickerProps, DateRangePickerProps, DateTimePickerFieldProps, MultipleDatePickerProps, TimePickerFieldProps, TimePickerLook, TimePickerProps
