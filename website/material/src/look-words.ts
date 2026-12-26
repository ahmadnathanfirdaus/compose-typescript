/**
 * What the names in `colors` and `parts` stand for. The names come from the types, and the build fails when one of them is on a page
 * and has no words here. A name means the same in every component, unless the component says otherwise in `EXCEPTIONS`.
 */
type Words = Record<string, string>;

const COLORS: Words = {
  container: "The background. The text on it follows, unless you give `content` too.",
  content: "Text and icons on it.",
  border: "The line around it.",
  icon: "The icon.",
  label: "The name of the control.",
  helperText: "The line below it.",
  error: "The name, the line, and the message while something is wrong.",
  selected: "What is chosen gets a tint of it.",
  selectedContent: "Text and icons on what is chosen.",
  checked: "The sign while it is on.",
  unchecked: "The sign while it is off.",
  focused: "The line and the name while people are in the field.",
  indicator: "How far it is.",
  track: "What is left.",
  thumb: "The round part that is moved.",
  secondary: "The second line.",
  separator: "What stands between two of them.",
  backdrop: "The shade over the page.",
  active: "The open one.",
  activeContent: "Text and icons on the open one.",
  line: "The line between two of them.",
  subheader: "The line below the title.",
};

const PARTS: Words = {
  startIcon: "The box around the icon before the words.",
  endIcon: "The box around the icon after the words.",
  loadingIndicator: "What turns while `loading`.",
  icon: "The icon.",
  label: "The words.",
  input: "The native `<input>`.",
  control: "The area around the sign, with the ripple.",
  helperText: "The line below it.",
  options: "What holds all choices.",
  field: "The box itself.",
  outline: "The line around the box.",
  startAdornment: "What stands before the text in the box.",
  endAdornment: "What stands after the text in the box.",
  arrow: "The arrow.",
  list: "The list that opens.",
  option: "One row of the list.",
  group: "The title above some rows.",
  thumb: "The round part that is moved.",
  track: "The line that it moves on.",
  avatar: "The picture.",
  action: "The place for a button.",
  closeButton: "The button that closes it.",
  message: "The words.",
  content: "What is inside.",
  title: "The title.",
  subheader: "The line below the title.",
  backdrop: "The shade over the page.",
  separator: "What stands between two of them.",
  link: "Every link.",
  current: "The open one.",
  indicator: "How far it is.",
  check: "The sign on a chosen one.",
  img: "The picture.",
  fallback: "The outline of a person, where there is nothing else.",
  surplus: "The last place, with the \"+3\".",
  badge: "The number or the dot itself.",
  deleteIcon: "The button that takes it away.",
  wrapper: "The box around the words.",
  secondaryAction: "The box around what is at the end.",
  expandIcon: "The box around the arrow.",
  expandIconWrapper: "The box around the arrow.",
  primary: "The first line.",
  secondary: "The second line.",
  caption: "The words below the table.",
  svg: "The drawing, as large as the component.",
  circle: "The line that is drawn.",
  bar1: "The bar.",
  bar2: "The second bar: the one that runs behind the first, or what is loaded already.",
  dashed: "The dots for what is still on its way.",
  focusHighlight: "The tint below the pointer and with the focus.",
  titleWrap: "The box around both lines.",
  subtitle: "The line below the title.",
  actionIcon: "The box around the button.",
};

const FIELD: { colors: Words; parts: Words } = { colors: { container: "The background of the box.", content: "The text in the box.", label: "The name, while nobody is in the field." }, parts: { label: "The name, which moves up." } };
const CHOICE: { colors: Words; parts: Words } = { colors: { label: "The words next to it.", error: "The star and the message while something is wrong." }, parts: { icon: "The sign itself.", label: "The words next to it." } };
const GROUPED: { colors: Words } = { colors: { border: "The line around the buttons." } };
const WRONG = "The name and the message while something is wrong.";
const GROUP: { colors: Words; parts: Words } = { colors: { label: "The name above the choices.", error: WRONG }, parts: { label: "The name above the choices." } };

const CHART: { colors: Words; parts: Words } = {
  colors: {
    container: "Behind the whole chart. By default there is nothing.", content: "The title, and numbers at the end of bars.", label: "The description, and the text of the axes.", grid: "The lines behind the shapes.",
    axis: "The lines of the axes.", cursor: "The mark at the pointer.", tooltip: "Behind the box next to the pointer.", tooltipContent: "The text in that box.", legend: "Behind each entry of the legend.", legendContent: "The text on them.",
    reference: "Lines and areas in `references`, and their label.", placeholder: "The shapes while it is loading.",
  },
  parts: {
    description: "The text below the title.", plot: "The part with the shapes.", legend: "The row above the chart.", legendItem: "One entry of it.", tooltip: "The box next to the pointer.", table: "The table, when it is visible.", cell: "One cell of it.",
    axis: "The text of the axes.", axisTitle: "The titles of the axes.", grid: "The lines behind the shapes.", cursor: "The mark at the pointer.", reference: "Lines and areas in `references`.", referenceLabel: "Their label.",
    bar: "One bar.", valueLabel: "One number on a bar or a slice.", line: "The line of a series.", area: "The area below it.", point: "One point.", slice: "One slice.", center: "What is in the middle.",
  },
};

const PAGES: { colors: Words; parts: Words } = { colors: { content: "The numbers, arrows, and dots.", selected: "The background of the open page.", selectedContent: "The number of the open page." }, parts: { icon: "The box around an arrow." } };
const PICKER = { ...FIELD, parts: { ...FIELD.parts, openPickerButton: "The button that opens it." } };
/** These come from what all charts share. */
const NO_AXES = "Nothing here, because there are no such axes.";
const WITHOUT_AXES: Words = { axis: NO_AXES, grid: NO_AXES, cursor: NO_AXES, reference: NO_AXES, label: "The description." };

const EXCEPTIONS: Record<string, { colors?: Words; parts?: Words }> = {
  typography: { colors: { content: "The text." } }, link: { colors: { content: "The words and the line below them." } },
  buttonGroup: GROUPED, toggleButtonGroup: { colors: { ...GROUPED.colors, selected: "Text and icons on what is on. The area behind them gets a tint of it." } },
  toggleButton: { colors: { selected: "Text and icons while it is on. The area behind them gets a tint of it." } },
  textField: FIELD, select: FIELD,
  numberField: { ...FIELD, parts: { ...FIELD.parts, increase: "The button for more.", decrease: "The button for less." } },
  autocomplete: {
    ...FIELD, parts: { ...FIELD.parts, arrow: "The button that opens the list.", clear: "The button that empties the field.", chip: "One of several choices.", match: "What was typed, in an option." },
  },
  checkbox: CHOICE, radio: CHOICE, radioGroup: GROUP, formGroup: GROUP,
  switch: {
    colors: { ...CHOICE.colors, checked: "The round part while it is on. The long part follows.", thumb: "The round part while it is off.", track: "The long part while it is off." },
    parts: { label: CHOICE.parts.label, control: "All of the switch, without the words.", thumb: "The round part.", track: "The long part." },
  },
  formControlLabel: { colors: { content: "The words.", error: "The star while something is wrong." } },
  formLabel: { colors: { content: "The text.", error: "The text while something is wrong." } }, formHelperText: { colors: { content: "The text.", error: "The text while something is wrong." } },
  slider: {
    colors: { track: "The part that is chosen. The rest and the thumb follow.", rail: "The rest of the line.", valueLabel: "The sign with the value.", label: "The name above it, and the words at the marks.", error: WRONG },
    parts: { label: "The name above it.", slider: "The line with everything on it.", rail: "The whole line.", track: "The part of it that is chosen.", mark: "One dot.", markLabel: "The words at a dot.", valueLabel: "The sign with the value." },
  },
  rating: { colors: { filled: "The stars that count.", empty: "The other stars.", label: "The name above them.", error: WRONG }, parts: { icon: "One star.", label: "The name above them." } },
  transferList: {
    colors: { container: "The background of both lists.", content: "The text in them.", checked: "The sign on what is marked.", error: "The message while something is wrong." },
    parts: { list: "The paper around one list.", header: "What is above it with `showSelectAll`.", button: "The buttons in the middle." },
  },
  svgIcon: { colors: { content: "The icon." } },
  divider: { colors: { border: "The line itself.", content: "The words on it." } },
  avatar: { colors: { border: "A ring outside of it, 2px wide." } },
  avatarGroup: { colors: { container: "The background of the last place, with the \"+3\".", content: "The number in it.", border: "The ring around each, in the color of what lies behind them." } },
  chip: { parts: { avatar: "The box around the avatar.", icon: "The box around the icon." } }, cardHeader: { parts: { avatar: "The box around the avatar.", content: "The box around both lines." } },
  listItem: { colors: { border: "The line below it." } }, listItemButton: { colors: { border: "The line below it." } }, listItemText: { colors: { content: "The first line." } },
  table: { colors: { content: "The text in every cell.", border: "The lines between the rows." } }, tableCell: { colors: { border: "The line below it." } }, tableRow: { colors: { content: "Text that a cell does not color itself." } },
  tableSortLabel: { colors: { content: "The words and the arrow." }, parts: { icon: "The box around the arrow." } },
  alert: { parts: { icon: "The box around the icon." } }, snackbar: { parts: { content: "The bar itself." } },
  circularProgress: { colors: { indicator: "The line that turns, or shows how far it is.", track: "The ring behind it. Giving it a color also shows it." }, parts: { track: "The ring behind it." } },
  skeleton: { colors: { container: "The shape." } },
  accordion: { colors: { border: "The line around it, and between two of them." } }, accordionSummary: { colors: { icon: "The arrow." }, parts: { content: "The box around the words." } },
  dialogContent: { colors: { border: "The line around it, and those of `dividers`." } },
  timelineConnector: { colors: { container: "The line." } },
  drawer: { colors: { border: "The line between it and the page.", backdrop: "The shade behind a temporary one." } },
  bottomNavigation: { colors: { border: "The line above it." } }, bottomNavigationAction: { colors: { selected: "Icon and words of the open one." } },
  breadcrumbs: { colors: { content: "The links.", current: "The open page." }, parts: { link: "Every step that is not the open one.", current: "The step of the open page.", more: "The button with the three dots." } },
  menuItem: { colors: { border: "The line below it." }, parts: { check: "The room for the mark at the start.", hint: "The keys at the end.", arrow: "The box around the arrow that opens another menu." } },
  pagination: PAGES, paginationItem: PAGES,
  tablePagination: { parts: { toolbar: "The row with everything in it.", selectLabel: "\"Rows per page:\"", select: "The choice of how many.", displayedRows: "\"1\u201310 of 97\"", actions: "The box around the arrows." } },
  scaffold: { parts: { content: "The `<main>`.", skipLink: "The link that leads over the menu." } },
  speedDial: { colors: { container: "The background of the button.", content: "The icon on it.", border: "The line around the button." }, parts: { fab: "The button.", actions: "The box around all actions." } },
  speedDialAction: { colors: { label: "The words next to it, with `showLabel`." }, parts: { label: "The words next to it, with `showLabel`." } },
  stepper: {
    colors: {
      container: "The background behind all steps.", content: "The label of steps that are open or done.", active: "The disc of steps that are open or done.", activeContent: "The number on a disc.", icon: "The disc of the other steps.",
      label: "Quieter text: the other labels, and what is below a label.", error: "The mark and the text of a step with a mistake.", line: "The line between two steps.",
    },
    parts: {
      step: "One step with all that belongs to it.", stepIcon: "The disc or the mark.", iconContainer: "The box around the disc.", labelContainer: "The box around the label and what is below it.", label: "The label.", optional: "The text below the label.",
      content: "What a `StepContent` shows.", connector: "The box around the line between two steps.",
    },
  },
  mobileStepper: { colors: { active: "The dot of the open step.", icon: "The other dots." }, parts: { dots: "The row of dots.", dot: "One dot.", progress: "The bar, with `variant: \"progress\"`." } },
  tabs: {
    colors: { content: "Words and icons of the other tabs.", selected: "Words and icon of the open tab. The line below it follows.", indicator: "The line below the open tab.", border: "The line below the whole row." },
    parts: { scroller: "The box that scrolls.", list: "The row with the tabs.", indicator: "The line below the open tab.", scrollButtons: "The arrows at both ends." },
  },
  tab: { colors: { selected: "Words and icon while it is open." }, parts: { icon: "The box around the icon." } },
  richTreeView: {
    colors: { container: "The background. Give `content` too where the text cannot be read on it.", content: "The text.", icon: "Arrows, icons, and empty checkboxes.", error: "The name of a branch that could not be loaded." },
    parts: { content: "One row.", iconContainer: "The place of the arrow.", checkbox: "The box around the checkbox.", icon: "The box around the icon.", label: "The name.", labelInput: "The field for another name." },
  },
  dataGrid: {
    colors: { content: "The text in the cells.", border: "The line around it, and the lines between the rows.", header: "Behind the names of the columns.", selected: "Chosen rows get a tint of it." },
    parts: {
      toolbar: "The row above, with the buttons.", main: "The box that scrolls.", columnHeaders: "The row with the names of the columns.", columnHeader: "One of the names.", row: "One row.", cell: "One cell.", groupRow: "The row above a group.",
      summary: "The row with the sums.", footerContainer: "The row below, with the pages.", selectionBar: "The bar for chosen rows.", panel: "What the buttons of the toolbar open.",
    },
  },
  dateCalendar: {
    colors: { container: "The background. Give `content` too where the text cannot be read on it.", content: "The numbers and the name of the month.", weekDay: "The letters above the days.", selected: "The circle of a chosen day. The days inside of a range follow.", selectedContent: "The number in that circle.", today: "The line around the day of today." },
    parts: {
      calendarHeader: "The row with the month and the arrows.", switchViewButton: "The name of the month, which opens the years.", previousIconButton: "The arrow to the month before.", nextIconButton: "The arrow to the next month.",
      weekDayLabel: "One letter above the days.", day: "The circle around a number.", choice: "One year or month in the lists.",
    },
  },
  pickersToolbar: {
    colors: { container: "The background. Give `content` too where the text cannot be read on it.", content: "What is chosen, in large letters.", quiet: "The part that is not worked on now.", title: "What it is for." },
    parts: { title: "What it is for.", content: "The row with what is chosen.", digits: "The fields for hours and minutes.", ampmButton: "The buttons for AM and PM." },
  },
  timeClock: {
    colors: { container: "The background. Give `content` too where the text cannot be read on it.", content: "The numbers.", clock: "The face.", selected: "The hand and what it points at.", selectedContent: "The number that it points at." },
    parts: {
      clock: "The face.", pin: "The dot in the middle.", pointer: "The line of the hand.", thumb: "The circle at the end of the hand.", number: "One number.", arrowSwitcher: "The box around the arrows above it.", ampmButton: "The buttons for AM and PM.",
    },
  },
  multiSectionDigitalClock: { colors: { container: "The background. Give `content` too where the text cannot be read on it.", content: "The numbers.", border: "The lines between the lists.", selected: "The background of a chosen one.", selectedContent: "The number on it." }, parts: { section: "One list.", item: "One number in it." } },
  datePicker: PICKER, dateRangePicker: PICKER, timePicker: PICKER, dateTimePicker: PICKER,
  pieChart: { colors: WITHOUT_AXES }, radarChart: { colors: { ...WITHOUT_AXES, grid: "The rings and the lines from the middle.", label: "The description, and the names around it." }, parts: { axis: "The names around it.", grid: "The rings and the lines from the middle.", area: "What is inside of a line. By default it is empty." } },
  gauge: { colors: { content: "The title, and the number in the middle.", label: "The description.", track: "The rest of the ring." }, parts: { track: "The ring behind the value." } },
  sparkline: { colors: { indicator: "The line, the area, or the bars." }, parts: { line: "The line.", area: "The area.", point: "The point on the last value." } },
};
/** Every chart has these. */
const CHARTS = new Set(["chart", "barChart", "lineChart", "areaChart", "comboChart", "scatterChart", "pieChart", "radarChart", "gauge", "sparkline"]);

export const lookWord = (look: string, kind: "colors" | "parts", name: string): string =>
  EXCEPTIONS[look]?.[kind]?.[name] ?? (CHARTS.has(look) ? CHART[kind][name] : undefined) ?? (kind === "colors" ? COLORS : PARTS)[name] ?? "";

/** For the test that nothing here is about a name that no longer exists. */
export const exceptionsOf = (): { look: string; kind: "colors" | "parts"; name: string }[] =>
  Object.entries(EXCEPTIONS).flatMap(([look, kinds]) => (["colors", "parts"] as const).flatMap((kind) => Object.keys(kinds[kind] ?? {}).map((name) => ({ look, kind, name }))));
