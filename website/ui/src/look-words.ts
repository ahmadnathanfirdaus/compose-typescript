/**
 * What the names in `colors` and `parts` stand for. The names come from the types, and the build fails when one of them has no
 * words here. A name means the same in every component, unless the component says otherwise in `EXCEPTIONS`.
 */
type Words = Record<string, string>;

const COLORS: Words = {
  container: "The background. The text and the side follow from it, unless you say others.",
  content: "Text and icons on it.",
  edge: "The side below it, which makes it stand out.",
  border: "The line around it.",
  icon: "The icon.",
  label: "The quieter text.",
  selected: "The background of what is chosen or on.",
  selectedContent: "Text and icons on what is chosen or on.",
  error: "The line and the message while something is wrong. It wins over `border`.",
  message: "The hint below.",
  track: "The part that is not reached or not on.",
  indicator: "How far it is.",
  thumb: "The key that is moved.",
  scrim: "The shade over what is behind it.",
  handle: "The line to drag at the top.",
  controls: "The bar behind the buttons.",
};

const PARTS: Words = {
  icon: "The box around the icon.",
  label: "The name of the control.",
  message: "The hint or the error below.",
  title: "The title.",
  text: "The text below the title.",
  field: "The box itself.",
  input: "The text in the box.",
  prefix: "The text before the value.",
  suffix: "The text after the value.",
  counter: "How much of the length is used.",
  arrow: "The arrow.",
  check: "The sign on a chosen one.",
  spinner: "What turns while `loading`.",
  scrim: "The shade over the page.",
  actions: "The row with the buttons.",
  indicator: "How far it is.",
  thumb: "The key that is moved.",
  track: "The groove it moves in.",
  handle: "The line to drag.",
  button: "Every small button.",
  controls: "The row with the buttons.",
  caption: "The caption.",
  time: "The time.",
  content: "What is inside.",
  option: "One of the choices.",
  box: "The square or the circle.",
  item: "One of them.",
  row: "One row.",
  cell: "One cell.",
  frame: "The plate that scrolls sideways.",
  head: "The row with the names of the columns.",
  headCell: "One name of a column.",
  sortButton: "The button in a head that sorts.",
  playButton: "The large button that plays and pauses.",
  seekBar: "The bar with the position.",
  separator: "What stands between two of them.",
  error: "The text when something went wrong.",
  link: "Every link.",
  line: "The line between two of them.",
  mark: "The mark.",
};

const FIELD_COLORS: Words = { container: "The background of the box.", content: "The text in the box.", label: "The label above.", icon: "The icons in the box." };
const FIELD_PARTS: Words = { label: "The label above.", icon: "The box around an icon, before and after the text." };
const KEY_FIELD: { colors: Words; parts: Words } = {
  colors: { ...FIELD_COLORS, edge: "The side below the closed field, which is a key." }, parts: { ...FIELD_PARTS, arrow: "The arrow that says it opens." },
};
const LISTED = { colors: { ...KEY_FIELD.colors, selected: "Behind a chosen row of the list." }, parts: { ...KEY_FIELD.parts, option: "One row of the list." } };
const PICKER = {
  ...LISTED,
  parts: { ...LISTED.parts, panel: "What opens: a popup, or a sheet on phones.", search: "The field to search in.", clear: "The button that takes the choice away.", group: "The name above a group." },
};
const PLACE: { colors: Words } = {
  colors: { content: "Text and icons of the places that are not open.", selected: "The key of the open one.", selectedContent: "Text and icons on that key.", edge: "The side of that key.", border: "The line around that key." },
};
const TABS = { ...PLACE.colors, container: "The tray they lie in." };
const MENU_ITEM = { colors: { ...PLACE.colors, icon: "The icon of the open one." }, parts: { label: "The words." } };
const BAR = { colors: { border: "The line between it and the page." } };
const FLOATING = { colors: { edge: "The side below it." } };
const SHEET = { colors: { ...FLOATING.colors, handle: "The line to drag at the top." }, parts: { handle: "The line to drag at the top." } };
const CHOICE: { colors: Words; parts: Words } = {
  colors: { container: "Inside of the box while it is off.", border: "The line around the box.", label: "The text next to it.", selected: "Inside of the box while it is on.", selectedContent: "The sign in the box." },
  parts: { box: "The square itself.", label: "The text next to it." },
};
const SLIDER = {
  colors: { indicator: "The part from the start to the value.", track: "The rest of the groove.", edge: "The side of the thumb.", mark: "The marks for steps.", label: "The label above." },
  parts: { indicator: "The part from the start to the value.", mark: "A mark for a step.", value: "The value at the end of the label.", label: "The label above." },
};
const TOGGLE = { colors: { container: "The background while it is off.", selected: "The background while it is on.", selectedContent: "Text and icons while it is on." } };
const CHIP = { colors: { edge: "The side below it, when it can be pressed." }, parts: { text: "The words.", check: "The sign while it is on.", remove: "The button that takes it away." } };
const TABLE = {
  colors: { label: "The text of the head.", headerContainer: "Behind the head.", border: "The lines between rows." },
  parts: { caption: "The name of the table." },
};
const CALENDAR = {
  colors: { container: "Behind the calendar.", label: "The names of the weekdays.", selected: "Chosen days.", selectedContent: "The number on a chosen day.", edge: "The side of a chosen day.", range: "The days between two chosen ones." },
  parts: { title: "The button with the month.", arrow: "The two buttons next to it.", weekday: "The name of a weekday.", day: "The box around a number.", choice: "A month or a year in the lists." },
};

const CHART: { colors: Words; parts: Words } = {
  colors: {
    container: "Behind the whole chart. By default there is nothing.", content: "The title, and numbers at the end of bars.", label: "The description, and the text of the axes.", grid: "The lines behind the shapes.",
    axis: "The line at 0.", cursor: "The mark at the pointer.", tooltip: "Behind the box next to the pointer.", tooltipContent: "The text in that box.", legend: "The keys of the legend.", legendContent: "The text on them.",
    reference: "Lines and areas in `references`, and their label.", placeholder: "The shapes while it is loading.",
  },
  parts: {
    description: "The text below the title.", plot: "The part with the shapes.", legend: "The row with the keys.", legendItem: "One key.", tooltip: "The box next to the pointer.", table: "The table, when it is visible.", cell: "One cell of it.",
    axis: "The text of the axes.", axisTitle: "The titles of the axes.", grid: "The lines behind the shapes.", cursor: "The mark at the pointer.", reference: "Lines and areas in `references`.", referenceLabel: "Their label.",
    bar: "One bar.", valueLabel: "One number on a bar or a slice.", line: "The line of a series.", area: "The area below it.", point: "One point.", slice: "One slice.", center: "What is in the middle.",
  },
};
const only = ({ colors, parts }: typeof CHART, names: string): typeof CHART => {
  const wanted = new Set(names.split(" "));
  return { colors, parts: Object.fromEntries(Object.entries(parts).filter(([name]) => wanted.has(name))) };
};
const CHART_PARTS = "description plot legend legendItem tooltip table cell";
const AXES_PARTS = `${CHART_PARTS} axis axisTitle grid cursor reference referenceLabel`;

const EXCEPTIONS: Record<string, { colors?: Words; parts?: Words }> = {
  scaffold: { colors: { container: "Behind the whole page." }, parts: { content: "The `<main>` with the content.", skipLink: "The link that jumps over the menu." } },
  topAppBar: { colors: { ...BAR.colors, scrolled: "The background once content passes under it." }, parts: { navigationIcon: "The place at the start." , actions: "The place at the end." } },
  bottomAppBar: BAR, navigationBar: BAR, navigationRail: BAR, permanentNavigationDrawer: BAR, dismissibleNavigationDrawer: BAR,
  navigationBarItem: MENU_ITEM, navigationRailItem: MENU_ITEM, navigationDrawerItem: MENU_ITEM,
  tabs: { colors: TABS, parts: { tab: "One tab.", panel: "The content below." } }, navigationTabs: { colors: TABS, parts: { tab: "One tab." } },
  card: { colors: { edge: "The side below it, when the whole card can be pressed." } },
  divider: { colors: { border: "The line itself." } },
  chip: CHIP,
  list: { colors: { icon: "The dots or the numbers." } },
  listItem: { colors: { label: "The text above and below the main one." }, parts: { overline: "The text above.", supporting: "The text below." } },
  toggleButton: TOGGLE, iconToggleButton: TOGGLE,
  segmentedButtonRow: { colors: { container: "The tray they lie in." } },
  segmentedButton: { colors: { content: "Text of those that are not chosen.", selected: "The key of the chosen one.", edge: "The side of that key." } },
  splitButton: { parts: { arrow: "The second key, with the arrow." } },
  extendedFloatingActionButton: { parts: { label: "The words." } },
  textField: { colors: FIELD_COLORS, parts: FIELD_PARTS }, textArea: { colors: FIELD_COLORS, parts: FIELD_PARTS }, secureTextField: { colors: FIELD_COLORS, parts: FIELD_PARTS },
  datePickerField: { colors: FIELD_COLORS, parts: FIELD_PARTS }, timePickerField: { colors: FIELD_COLORS, parts: FIELD_PARTS }, dateTimePickerField: { colors: FIELD_COLORS, parts: FIELD_PARTS },
  select: KEY_FIELD,
  autocomplete: { ...LISTED, parts: { ...LISTED.parts, list: "The list below the field." } },
  searchableSelect: PICKER, multiSelect: PICKER,
  searchBar: { colors: { container: "The background of the field." }, parts: { panel: "What opens below the field." } },
  searchSuggestion: { colors: { active: "Behind the one that the arrow keys are on." } },
  highlightedText: { colors: { match: "The letters that fit." }, parts: { match: "The letters that fit." } },
  checkbox: CHOICE,
  radioGroup: { colors: CHOICE.colors, parts: { box: "The circle.", label: "The name of the group.", options: "What holds all choices.", option: "One choice with its circle." } },
  switch: { colors: { track: "The groove while it is off.", selected: "The groove while it is on.", border: "The line around the groove.", edge: "The side of the thumb.", label: "The text next to it." }, parts: { track: "The groove.", label: "The text next to it." } },
  slider: SLIDER, rangeSlider: SLIDER,
  numberStepper: {
    colors: { ...FIELD_COLORS, key: "The two buttons.", edge: "The side of the buttons.", icon: "The signs on the buttons." },
    parts: { ...FIELD_PARTS, decrease: "The button for less.", increase: "The button for more.", icon: "The signs on the buttons." },
  },
  otpField: { colors: { container: "Every place.", content: "The characters.", border: "The line around every place.", label: "The label above.", icon: "The sign between two groups." }, parts: { field: "What holds all places.", cell: "One place.", separator: "What stands between two groups.", label: "The label above." } },
  rating: { colors: { selected: "Stars that are given.", border: "The line around stars that are not.", label: "The name of what is rated." }, parts: { star: "One star.", label: "The name of what is rated." } },
  dialog: FLOATING, drawer: FLOATING, fullScreenDialog: FLOATING, alertDialog: FLOATING, popup: FLOATING, richTooltip: { ...FLOATING, parts: { action: "The button below the text." } },
  modalNavigationDrawer: FLOATING, dropdownMenu: FLOATING,
  dropdownMenuItem: { colors: { icon: "The mark and the arrow." }, parts: { check: "The mark of a chosen one.", shortcut: "The keys at the end.", arrow: "The arrow of an item that opens another menu." } },
  dropdownMenuGroup: { colors: { label: "The name above the group." }, parts: { label: "The name above the group." } },
  modalBottomSheet: { ...SHEET, parts: { ...SHEET.parts, content: "The room around the content." } }, bottomSheetScaffold: { ...SHEET, parts: { ...SHEET.parts, sheet: "The sheet itself." } },
  accordion: { colors: { border: "The line below it.", icon: "The arrow." }, parts: { header: "The row that is pressed.", content: "What folds open." } },
  breadcrumbs: { colors: { content: "The open page.", link: "The steps before it.", icon: "The sign between two steps." }, parts: { current: "The open page.", more: "The button for the steps that do not fit." } },
  stepper: {
    colors: {
      current: "The mark of the open step.", currentContent: "The number on it.", done: "The mark of a finished step.", doneContent: "The sign on it.", container: "The mark of a step that is still to come.",
      content: "The names.", border: "The line around that mark.", edge: "The side of a mark that can be pressed.", line: "The line between two steps.", error: "The mark and the text of a step with a mistake.",
    },
    parts: { step: "One step.", mark: "The circle.", label: "The name of a step.", description: "The text below the name.", summary: "The line such as \"Step 2 of 4\"." },
  },
  timeline: { colors: { mark: "The dot, or what is behind an icon.", label: "The times.", line: "The line between two of them.", icon: "The icon on the mark." }, parts: { mark: "The dot, or the circle with an icon." } },
  treeView: { colors: { container: "Behind the rows.", selected: "Behind a chosen row.", icon: "The arrow of a branch, and the icon.", error: "The name of what could not be loaded." }, parts: { toggle: "The arrow of a branch.", check: "The checkbox.", label: "The name.", nameField: "The field for a new name.", icon: "What `icon` draws." } },
  chart: only(CHART, CHART_PARTS), barChart: only(CHART, `${AXES_PARTS} bar valueLabel`), lineChart: only(CHART, `${AXES_PARTS} line point`), areaChart: only(CHART, `${AXES_PARTS} line area point`),
  comboChart: only(CHART, `${AXES_PARTS} bar valueLabel line area point`), scatterChart: only(CHART, `${AXES_PARTS} point`), pieChart: only(CHART, `${CHART_PARTS} slice valueLabel center`),
  radarChart: only(CHART, `${CHART_PARTS} axis grid line area point`),
  gauge: {
    colors: { container: CHART.colors.container, content: "The title, and the value in the middle.", label: "The description.", indicator: "The ring up to the value.", track: "The rest of the ring." },
    parts: { description: CHART.parts.description, indicator: "The ring up to the value.", track: "The rest of the ring.", center: CHART.parts.center },
  },
  sparkline: { colors: { indicator: "The line, the area, or the bars.", placeholder: CHART.colors.placeholder }, parts: { line: "The line.", area: CHART.parts.area, bar: CHART.parts.bar, point: "The point at the last value." } },
  avatar: { colors: { content: "The initials.", border: "A ring around the circle, in the color of what lies behind." }, parts: { picture: "The picture.", initials: "The initials.", icon: "The person, when there is no name.", status: "The dot in the corner." } },
  avatarGroup: { colors: { container: "Behind the \"+3\".", content: "The \"+3\".", border: "The ring that keeps the circles apart.", edge: "The side of the \"+3\", when it can be pressed." }, parts: { avatar: "Every circle.", more: "The \"+3\"." } },
  emptyState: { colors: { label: "The text below the title.", iconContainer: "The circle behind the icon." } },
  codeBlock: { colors: { label: "The title and the button that copies." }, parts: { code: "The code.", copy: "The button that copies." } },
  kbd: { parts: { key: "One key." } },
  table: TABLE,
  dataTable: {
    colors: { ...TABLE.colors, selected: "Chosen rows.", indicator: "The mark of chosen rows, and of a width that is being changed." },
    parts: { ...TABLE.parts, filters: "The panel with the filters.", footer: "The row with the sums.", group: "The row above a group.", toolbar: "The row above the table.", selectionBar: "What shows while rows are chosen.", pagination: "The pages below the table." },
  },
  pagination: { colors: { container: "The tray with the pages.", selected: "The open page.", edge: "The side of the open page.", label: "The text such as \"21 to 40 of 213\"." }, parts: { tray: "The tray with the pages.", item: "Every number and arrow.", arrow: "Only the arrows.", range: "The text such as \"21 to 40 of 213\".", pageSize: "The select for the number of rows." } },
  carousel: { colors: { content: "The text such as \"Day 1 of 7\".", indicator: "The dots.", selected: "The dot of the item that shows." }, parts: { controls: "The arrows and the dots.", indicator: "One dot.", track: "What scrolls." } },
  pagerIndicator: { colors: { content: "The text, when there are too many pages for dots.", indicator: "The dots.", selected: "The dot of the open page." }, parts: { indicator: "One dot." } },
  infiniteList: { parts: { list: "The items.", footer: "What is below the items.", more: "The button for more.", end: "The text at the end." } },
  permissionGate: { colors: { label: "The reason below the title." }, parts: { button: "The button that asks." } },
  loadingOverlay: { colors: { edge: "The side below the box.", scrim: "The veil over what is blocked." }, parts: { message: "The box with the spinner." } },
  navigationProgress: { colors: { indicator: "The line." } },
  circularProgressIndicator: { colors: { track: "What is left." } }, linearProgressIndicator: { colors: { track: "What is left." } },
  skeleton: { colors: { container: "The gray shape." } }, skeletonCard: { colors: { container: "Behind the shapes." } },
  snackbar: { colors: { ...FLOATING.colors, action: "The button with the action." }, parts: { action: "The button with the action.", dismiss: "The button that closes it.", message: "The message itself." } },
  pullToRefreshBox: { colors: { container: "The round sign.", content: "The arrow and the spinner." }, parts: { indicator: "The round sign.", button: "The button for the keyboard." } },
  swipeToDismissBox: { colors: { container: "Behind the item that moves." }, parts: { item: "The item that moves.", actions: "The box with the buttons for the keyboard." } },
  videoPlayer: { colors: { controls: "Behind the buttons.", indicator: "The part that was played.", track: "The part that is still to come." }, parts: { caption: "The captions.", button: "Every small button." } },
  seekBar: { colors: { fill: "The part that was played.", buffered: "The part that is loaded.", track: "The rest.", edge: "The side of the thumb." }, parts: { fill: "The part that was played." } },
  audioPlayer: { colors: { container: "Behind the player. It has none by itself.", label: "The time and the name of the artist.", track: "The part that is still to come.", indicator: "The part that was played.", error: "The text when it cannot be played." }, parts: { artwork: "The picture.", text: "The name of the artist." } },
  waveformBar: { colors: { indicator: "The part that was played.", track: "The part that is still to come." } },
  calendar: CALENDAR,
  datePickerDialog: { colors: { ...CALENDAR.colors, container: "Behind the dialog." }, parts: { ...CALENDAR.parts, heading: "The heading of the dialog." } },
  timePicker: {
    colors: { container: "The hours and the minutes.", selected: "The one that is being changed.", track: "The face of the clock.", handle: "The hand of the clock." },
    parts: { field: "The hours, and the minutes.", dial: "The clock.", handle: "The round end of the hand.", number: "Every number on the clock.", separator: "The sign between hours and minutes." },
  },
  fileDropZone: { colors: { container: "The area.", selected: "The area while files are held above it.", label: "The hint." }, parts: { button: "The area itself.", text: "The hint." } },
  fileThumbnail: { colors: { container: "Behind the sign for a file without a picture." } },
  uploadItem: { colors: { container: "Behind the row. It has none by itself.", label: "The text below the name.", error: "The text when it failed.", track: "What is left." }, parts: { title: "The name of the file.", text: "The text below the name.", progress: "The bar." } },
  uploadSummary: { colors: { label: "The words.", track: "What is left." }, parts: { label: "The words.", progress: "The bar." } },
  imageCropper: { colors: { container: "Behind the picture.", border: "The line of the frame.", scrim: "The shade over what is cut off.", handle: "The corners to drag.", edge: "The side of the corners." }, parts: { area: "The whole area.", frame: "The part that is kept.", handle: "A corner to drag." } },
  imageViewer: { colors: { container: "Behind the picture.", indicator: "The line around the open thumbnail." }, parts: { bar: "The row at the top.", position: "The text such as \"2 of 5\".", thumbnails: "The row of small pictures.", thumbnail: "One small picture." } },
  imageQualityPicker: { colors: { container: "Every row.", label: "The smaller text.", selected: "The chosen row." }, parts: { heading: "The question.", option: "One row.", title: "The name of a choice.", text: "The smaller text.", size: "The size of the file." } },
  qrScanner: {
    colors: { container: "The area before the camera is on.", frame: "The corners that show where to aim.", mark: "The line around a code that was found.", scrim: "The shade around the frame.", error: "The text when something went wrong." },
    parts: { text: "The words before the camera is on.", startButton: "The button that starts the camera.", imageButton: "The button that reads a picture.", frame: "The corners that show where to aim.", mark: "The line around a code that was found.", status: "The line that says what is going on.", controls: "The row at the bottom." },
  },
};

export const lookWord = (look: string, kind: "colors" | "parts", name: string): string =>
  EXCEPTIONS[look]?.[kind]?.[name] ?? (kind === "colors" ? COLORS : PARTS)[name] ?? "";

/** For the test that nothing here is about a name that no longer exists. */
export const exceptionsOf = (): { look: string; kind: "colors" | "parts"; name: string }[] =>
  Object.entries(EXCEPTIONS).flatMap(([look, kinds]) => (["colors", "parts"] as const).flatMap((kind) => Object.keys(kinds[kind] ?? {}).map((name) => ({ look, kind, name }))));
