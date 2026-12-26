# compose-typescript/date

## Composables

```text
BasicCalendar(p)
BasicCalendar p: label: string; selection: CalendarSelection; months?: 1 | 2; enabled?: boolean; today?: LocalDate | null; autofocus?: boolean; name?: string; header?: (header: CalendarHeader) => void; monthTitle?: (title: string) => void; monthsModifier?: ModifierChain
BasicCalendar p: weekdayModifier?: ModifierChain; weekdayStyle?: "long" | "narrow" | "short"; choicesModifier?: ModifierChain; choiceModifier?: ModifierChain; yearsPerRow?: number; monthsPerRow?: number; locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean
BasicCalendar p: showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined; dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"
BasicCalendar p: labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; modifier?
BasicDateField(p, content: (field: DateFieldScope) => void)
BasicDateField p: picker?: (field: DateFieldScope) => void; state?: DatePickerState; value?: LocalDate | null; onValueChange?: (date: LocalDate | null) => void; format?: DateFormat; initialMonth?: LocalDate; today?: LocalDate; name?: string; placeholder?: string; autocomplete?: string
BasicDateField p: inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; locale?: string
BasicDateField p: timeZone?: string; labels?: Partial<DateLabels>
BasicDateTimeField(p, content: (field: DateTimeFieldScope) => void)
BasicDateTimeField p: picker?: (field: DateTimeFieldScope) => void; value?: LocalDateTime | null; onValueChange?: (value: LocalDateTime | null) => void; min?: LocalDateTime; max?: LocalDateTime; minuteStep?: number; hour12?: boolean; format?: DateFormat; today?: LocalDate; name?: string
BasicDateTimeField p: placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; isSelectable?: (date: LocalDate) => boolean
BasicDateTimeField p: locale?: string; timeZone?: string; labels?: Partial<DateLabels>
BasicPickerInput(options: { field?: FieldIds; label?: string; invalid?: boolean; modifier? })
BasicTimeDial(p?)
BasicTimeDial p: numberModifier?: (number: DialNumber) => ModifierChain | undefined; hand?: (hand: DialHand) => void; modifier?
BasicTimeField(p, content: (field: TimeFieldScope) => void)
BasicTimeField p: picker?: (field: TimeFieldScope) => void; state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean
BasicTimeField p: required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; min?: LocalTime; max?: LocalTime; minuteStep?: number
BasicTimeInput(options: { part: "hour" | "minute"; modifier? })
BasicTimeList(p)
BasicTimeList p: part: "hour" | "minute" | "dayPeriod"; minuteStep?: number; choiceModifier?: ModifierChain; modifier?
BasicTimePicker(p, content: (time: TimePickerScope) => void)
BasicTimePicker p: label: string; state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; dial?: boolean; enabled?: boolean; name?: string; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; min?: LocalTime; max?: LocalTime
BasicTimePicker p: minuteStep?: number; modifier?; verticalArrangement?: Arrangement; horizontalAlignment?: string
```

## Composables that return a value

```text
rememberDateFieldSelection(options): CalendarSelection
rememberDateFieldSelection options: today: LocalDate | null; initialMonth: LocalDate | undefined; value: T | null; labels: DateLabels; enabled: boolean; problem: string | null; button: CalendarButton; isOpen: boolean; opensFrom: "field" | "bottom"; anchor: ElementRef; open: () => void
rememberDateFieldSelection options: close: () => void; choose: (value: T | null, isDone?: boolean) => void
rememberDateLabels(component: string, own, required: (keyof DateLabels)[]): DateLabels
rememberDateLabels own: previousMonth?: string; nextMonth?: string; chooseMonth?: string; year?: string; month?: string; week?: string; rangeStart?: string; rangeEnd?: string; openCalendar?: string; openClock?: string; confirm?: string; cancel?: string; hours?: string; minutes?: string
rememberDateLabels own: dayPeriod?: string; useKeyboard?: string; useDial?: string; date?: string; time?: string; problem?: (problem: DateProblem, limit: string | null) => string
rememberDatePickerState(options?: { initialDate?: LocalDate | null; initialMonth?: LocalDate }): DatePickerState
rememberDateRangePickerState(options?: { initialRange?: DateRange; initialMonth?: LocalDate }): DateRangePickerState
rememberDateRangeSelection(p?): DateRangeSelection
rememberDateRangeSelection p: state?: DateRangePickerState; value?: DateRange; onValueChange?: (range: DateRange) => void; presets?: readonly DateRangePreset[]; allowGaps?: boolean; timeZone?: string; today?: LocalDate; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean
rememberDateSelection(p?: { state?: DatePickerState; value?: LocalDate | null; onValueChange?: (date: LocalDate) => void }): DateSelection
rememberDateTimeHalves(p): DateTimeHalves
rememberDateTimeHalves p: value?: LocalDateTime | null; onValueChange?: (value: LocalDateTime | null) => void; min?: LocalDateTime; max?: LocalDateTime; hour12?: boolean; today?: LocalDate; locale?: string; labels?: Partial<DateLabels>; timeZone?: string; showTimeZone?: boolean
rememberDateTimeHalves p: onProblemChange?: (problem: DateProblem | null) => void
rememberMultipleDateSelection(options): CalendarSelection
rememberMultipleDateSelection options: values: readonly LocalDate[]; onValuesChange: (dates: LocalDate[]) => void; maxCount?: number
rememberTimePickerState(initialTime?: LocalTime | null): TimePickerState
rememberToday(timeZone?: string): State<`${number}-${number}-${number}` | null>
```

## Functions, classes, and constants

```text
DatePickerState = class (options?: { initialDate?: LocalDate | null; initialMonth?: LocalDate })
DatePickerState: selectedDate, displayedMonth
DatePickerState.select(date: LocalDate | null)
DateRangePickerState = class (options?: { initialRange?: DateRange; initialMonth?: LocalDate })
DateRangePickerState: selectedRange, displayedMonth
DateRangePickerState.select(range: { start: LocalDate | null; end: LocalDate | null })
DisplayedMonth = class (initial?: LocalDate | null)
DisplayedMonth: displayedMonth
EMPTY_RANGE: start, end
LocalDateLabels: madeAt, isStatic, current
LocalDateLabels.provides(value): ProvidedValue
LocalDateLabels.provides value: previousMonth?: string; nextMonth?: string; chooseMonth?: string; year?: string; month?: string; week?: string; rangeStart?: string; rangeEnd?: string; openCalendar?: string; openClock?: string; confirm?: string; cancel?: string; hours?: string; minutes?: string
LocalDateLabels.provides value: dayPeriod?: string; useKeyboard?: string; useDial?: string; date?: string; time?: string; problem?: (problem: DateProblem, limit: string | null) => string
TimePickerState = class (initialTime?: LocalTime | null)
TimePickerState: selectedTime
clipRange(options: { start: LocalDate; end: LocalDate }, min?: LocalDate | null, max?: LocalDate | null): CompleteDateRange | null
coerceDateIn(date: LocalDate, min?: LocalDate | null, max?: LocalDate | null): `${number}-${number}-${number}`
coerceTimeIn(time: LocalTime, min?: LocalTime | null, max?: LocalTime | null): `${number}:${number}`
dateOf(dateTime: LocalDateTime): `${number}-${number}-${number}`
datePartsOf(date: LocalDate): DateParts
dateProblem(date: LocalDate, options: { min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean }): DateProblem | null
datesIn(options: { start: LocalDate; end: LocalDate }): `${number}-${number}-${number}`[]
dayOfWeek(date: LocalDate): Weekday
dayPeriodNames(locale: string): [am: string, pm: string]
daysBetween(from: LocalDate, to: LocalDate): number
daysInMonth(year: number, month: number): number
dialHandLine(options: { angle: number; length: number }, width: number): ModifierChain
endOfMonth(date: LocalDate): `${number}-${number}-${number}`
extendRange(range: { start: LocalDate | null; end: LocalDate | null }, date: LocalDate, isFree?: (date: LocalDate) => boolean): DateRange
firstDayOfWeek(locale: string): Weekday
formatDate(date: LocalDate, locale: string, format?: DateFormat): string
formatDateRange(options: { start: LocalDate; end: LocalDate }, locale: string, format?: DateFormat): string
formatDateTime(dateTime: LocalDateTime, locale: string, options?: { date?: DateFormat; hour12?: boolean }): string
formatDateTimeRange(start: LocalDateTime, end: LocalDateTime, locale: string, options?: { date?: DateFormat; hour12?: boolean }): string
formatTime(time: LocalTime, locale: string, format?: { hour12?: boolean }): string
fromEpochDay(epochDay: number): `${number}-${number}-${number}`
isCompleteRange(range: { start: LocalDate | null; end: LocalDate | null }): boolean
isInRange(date: LocalDate, options: { start: LocalDate | null; end: LocalDate | null }): boolean
isLeapYear(year: number): boolean
isLocalDate(value: unknown): boolean
isLocalDateTime(value: unknown): boolean
isLocalTime(value: unknown): boolean
isSameRange(a: { start: LocalDate | null; end: LocalDate | null }, b: { start: LocalDate | null; end: LocalDate | null }): boolean
isoWeekOf(date: LocalDate): { year: number; week: number; }
lengthInDays(options: { start: LocalDate; end: LocalDate }): number
localDate(year: number, month: number, day: number): `${number}-${number}-${number}`
localDateFromIso(text: string): `${number}-${number}-${number}` | null
localDateOrNull(year: number, month: number, day: number): `${number}-${number}-${number}` | null
localDateTime(date: LocalDate, time: LocalTime): `${number}-${number}-${number}T${number}:${number}`
localDateTimeAt(instant: Instant, timeZone: string): `${number}-${number}-${number}T${number}:${number}`
localDateTimeFromIso(text: string): `${number}-${number}-${number}T${number}:${number}` | null
localTime(hour: number, minute: number): `${number}:${number}`
localTimeFromIso(text: string): `${number}:${number}` | null
localTimeOrNull(hour: number, minute: number): `${number}:${number}` | null
minuteOfDay(time: LocalTime): number
minutesBetween(from: LocalDateTime, to: LocalDateTime): number
monthAround(date: LocalDate): CompleteDateRange
monthNames(locale: string, style?: "long" | "narrow" | "short"): string[]
monthsBetween(from: LocalDate, to: LocalDate): number
nowIn(timeZone: string, now?: Instant): `${number}-${number}-${number}T${number}:${number}`
parseDate(text: string, locale: string, options?: { today?: LocalDate; latestYear?: number }): `${number}-${number}-${number}` | null
parseTime(text: string, locale: string): `${number}:${number}` | null
plainNumber(n: number, locale: string): string
plusDays(date: LocalDate, days: number): `${number}-${number}-${number}`
plusMinutes(dateTime: LocalDateTime, minutes: number): `${number}-${number}-${number}T${number}:${number}`
plusMinutesOfDay(time: LocalTime, minutes: number): `${number}:${number}`
plusMonths(date: LocalDate, months: number): `${number}-${number}-${number}`
plusWeeks(date: LocalDate, weeks: number): `${number}-${number}-${number}`
plusYears(date: LocalDate, years: number): `${number}-${number}-${number}`
possibleInstants(dateTime: LocalDateTime, timeZone: string): PossibleInstants
rangesOverlap(a: { start: LocalDate; end: LocalDate }, b: { start: LocalDate; end: LocalDate }): boolean
readTypedDate(text: string, locale: string, options?: { today?: LocalDate; latestYear?: number }): TypedDate | null
readTypedTime(text: string, locale: string): TypedTime | null
roundTime(time: LocalTime, step: number): `${number}:${number}`
startOfMonth(date: LocalDate): `${number}-${number}-${number}`
startOfWeek(date: LocalDate, firstDay: 1 | 2 | 3 | 4 | 5 | 6 | 7): `${number}-${number}-${number}`
systemTimeZone(): string
timeOf(dateTime: LocalDateTime): `${number}:${number}`
timeOfMinute(minutes: number): `${number}:${number}`
timePartsOf(time: LocalTime): TimeParts
timeProblem(time: LocalTime, options: { min?: LocalTime; max?: LocalTime; minuteStep?: number }): DateProblem | null
timeZoneLabel(timeZone: string, locale: string, at: Instant): string
toAsciiDigits(text: string, locale: string): string
toEpochDay(date: LocalDate): number
toInstant(dateTime: LocalDateTime, timeZone: string, choice?: "compatible" | "earlier" | "later"): Date
toIsoWithOffset(dateTime: LocalDateTime, timeZone: string, choice?: "compatible" | "earlier" | "later"): string
todayIn(timeZone: string, now?: Instant): `${number}-${number}-${number}`
twoDigits(n: number, locale: string): string
usesHour12(locale: string): boolean
weekAround(date: LocalDate, firstDay: 1 | 2 | 3 | 4 | 5 | 6 | 7): CompleteDateRange
weekdayNames(locale: string, style?: "long" | "narrow" | "short", firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7): string[]
yearsBetween(from: LocalDate, to: LocalDate): number
```

## Types

```text
type BasicPickerInputProps: field?: FieldIds; label?: string; invalid?: boolean; modifier?
type BasicTimeInputProps: part: "hour" | "minute"; modifier?
type CalendarButton: contentDescription: string; onClick: () => void; enabled: boolean; modifier: ModifierChain
type CalendarDayState: isSelected: boolean; isInRange: boolean; isRangeStart: boolean; isRangeEnd: boolean; isToday: boolean; isOutside: boolean; isEnabled: boolean
type CalendarHeader: title: string; isChoosing: boolean; titleButton: CalendarButton; previous: CalendarButton | null; next: CalendarButton | null
type CalendarMarks: selected: readonly LocalDate[]; range?: DateRange
type CalendarOptions: locale?: string; firstDay?: 1 | 2 | 3 | 4 | 5 | 6 | 7; showWeekNumbers?: boolean; showOutsideDates?: boolean; timeZone?: string; dayContent?: (date: LocalDate) => void; dayDescription?: (date: LocalDate) => string | undefined
type CalendarOptions: dayModifier?: (date: LocalDate, state: CalendarDayState) => ModifierChain | undefined; dayHeight?: number; initialView?: "days" | "years"; labels?: Partial<DateLabels>; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean
type CalendarSelection: display: DisplayedMonth; marks: CalendarMarks; isMultiple: boolean; onPick: (date: LocalDate) => void; canPick?: (date: LocalDate) => boolean
type ClockChangeChoice = "compatible" | "earlier" | "later"
type CompleteDateRange: start: LocalDate; end: LocalDate
type DateFieldBehavior: state?: DatePickerState; value?: LocalDate | null; onValueChange?: (date: LocalDate | null) => void; format?: DateFormat; initialMonth?: LocalDate; today?: LocalDate; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"
type DateFieldBehavior: autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean; locale?: string; timeZone?: string
type DateFieldBehavior: labels?: Partial<DateLabels>
type DateFormat = "full" | "long" | "medium" | "numeric" | DateFormatParts
type DateFormatParts: weekday?: "long" | "short" | "narrow"; day?: "numeric" | "2-digit"; month?: "numeric" | "2-digit" | "long" | "short" | "narrow"; year?: "numeric" | "2-digit"
type DateLabels: previousMonth: string; nextMonth: string; chooseMonth: string; year: string; month: string; week: string; rangeStart: string; rangeEnd: string; openCalendar: string; openClock: string; confirm: string; cancel: string; hours: string; minutes: string; dayPeriod: string
type DateLabels: useKeyboard: string; useDial: string; date: string; time: string; problem: (problem: DateProblem, limit: string | null) => string
type DateLimits: min?: LocalDate; max?: LocalDate; isSelectable?: (date: LocalDate) => boolean
type DateParts: year: number; month: number; day: number
type DatePickerStateOptions: initialDate?: LocalDate | null; initialMonth?: LocalDate
type DateProblem = "unparsable" | "too-early" | "too-late" | "unavailable"
type DateRange: start: LocalDate | null; end: LocalDate | null
type DateRangeChoice: label: string; isChosen: boolean; enabled: boolean; onClick: () => void
type DateRangePickerStateOptions: initialRange?: DateRange; initialMonth?: LocalDate
type DateRangePreset: label: string; rangeOf: (today: LocalDate) => CompleteDateRange
type DateRangeSelection: range: DateRange; presets: readonly DateRangeChoice[]; today: LocalDate | null; display: DisplayedMonth; marks: CalendarMarks; isMultiple: boolean; onPick: (date: LocalDate) => void; canPick?: (date: LocalDate) => boolean
type DateSelection: value: LocalDate | null; display: DisplayedMonth; marks: CalendarMarks; isMultiple: boolean; onPick: (date: LocalDate) => void; canPick?: (date: LocalDate) => boolean
type DateSelectionOptions: state?: DatePickerState; value?: LocalDate | null; onValueChange?: (date: LocalDate) => void
type DateTimeFieldBehavior: value?: LocalDateTime | null; onValueChange?: (value: LocalDateTime | null) => void; min?: LocalDateTime; max?: LocalDateTime; minuteStep?: number; hour12?: boolean; format?: DateFormat; today?: LocalDate; name?: string; placeholder?: string; autocomplete?: string
type DateTimeFieldBehavior: inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; isSelectable?: (date: LocalDate) => boolean; locale?: string; timeZone?: string
type DateTimeFieldBehavior: labels?: Partial<DateLabels>
type DateTimeFieldScope: today: LocalDate | null; value: T | null; labels: DateLabels; enabled: boolean; problem: string | null; button: CalendarButton; isOpen: boolean; opensFrom: "field" | "bottom"; anchor: ElementRef; open: () => void; close: () => void
type DateTimeFieldScope: choose: (value: T | null, isDone?: boolean) => void; enterCloses: ModifierChain
type DateTimeFormat: date?: DateFormat; hour12?: boolean
type DateTimeHalves: date: Half<LocalDate>; time: Half<LocalTime>; problem: string | null; today: LocalDate | null; timeZone: string | null
type DialHand: value: number; angle: number; length: number; left: string; top: string; isBetween: boolean
type DialNumber: value: number; isSelected: boolean; isInner: boolean
type Instant = Date | number | string
type LocalDate = `${number}-${number}-${number}`
type LocalDateTime = `${LocalDate}T${LocalTime}`
type LocalTime = `${number}:${number}`
type NameStyle = "long" | "short" | "narrow"
type ParseDateOptions: today?: LocalDate; latestYear?: number
type PickerFieldBehavior: name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean; invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void
type PickerFieldScope: value: T | null; labels: DateLabels; enabled: boolean; problem: string | null; button: CalendarButton; isOpen: boolean; opensFrom: "field" | "bottom"; anchor: ElementRef; open: () => void; close: () => void; choose: (value: T | null, isDone?: boolean) => void
type PossibleInstants: kind: "unique" | "skipped" | "repeated"; earlier: Date; later: Date
type TimeFieldBehavior: state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; name?: string; placeholder?: string; autocomplete?: string; inputMode?: "text" | "numeric" | "decimal"; autofocus?: boolean; required?: boolean; enabled?: boolean
type TimeFieldBehavior: invalid?: boolean; onProblemChange?: (problem: DateProblem | null) => void; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; min?: LocalTime; max?: LocalTime; minuteStep?: number
type TimeFieldScope: enterCloses: ModifierChain; value: T | null; labels: DateLabels; enabled: boolean; problem: string | null; button: CalendarButton; isOpen: boolean; opensFrom: "field" | "bottom"; anchor: ElementRef; open: () => void; close: () => void
type TimeFieldScope: choose: (value: T | null, isDone?: boolean) => void
type TimeFormat: hour12?: boolean
type TimeLimits: min?: LocalTime; max?: LocalTime; minuteStep?: number
type TimeOptions: locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; min?: LocalTime; max?: LocalTime; minuteStep?: number
type TimePart = "hour" | "minute"
type TimeParts: hour: number; minute: number
type TimePickerBehavior: label: string; state?: TimePickerState; value?: LocalTime | null; onValueChange?: (time: LocalTime | null) => void; dial?: boolean; enabled?: boolean; name?: string; locale?: string; hour12?: boolean; labels?: Partial<DateLabels>; min?: LocalTime; max?: LocalTime
type TimePickerBehavior: minuteStep?: number
type TimePickerScope: labels: DateLabels; enabled: boolean; isHour12: boolean; isPm: boolean; setPm: (isPm: boolean) => void; dayPeriods: readonly [string, string]; showsDial: boolean; toggleDial: () => void; part: "hour" | "minute"; showPart: (part: TimePart) => void
type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7
```

Types of options that are written out above: BasicCalendarProps, BasicDateFieldProps, BasicDateTimeFieldProps, BasicTimeDialProps, BasicTimeFieldProps, BasicTimeListProps, BasicTimePickerProps, DateFieldScope, DateRangeSelectionOptions, DateTimeHalvesOptions, MultipleDateSelectionOptions
