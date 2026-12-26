import { pages, type NavigationSection } from "../../shared/navigation.ts";

/** A section shows as soon as it has a page. */
const ALL: NavigationSection[] = [
  { title: "Start", pages: pages("guide", { "getting-started": "Getting started", "from-material-ui": "Coming from Material UI" }) },
  {
    title: "Make it yours",
    pages: [
      ...pages("guide", { theme: "Theme and dark mode", changing: "Change a component" }),
      { path: "/theme", label: "Try a theme" },
      ...pages("guide", { density: "Density", "with-compose-ui": "Next to Compose UI" }),
    ],
  },
  { title: "Components", pages: [{ path: "/components", label: "All components" }] },
  {
    title: "Layout",
    pages: pages("components", { box: "Box", container: "Container", "css-baseline": "CssBaseline", grid: "Grid", stack: "Stack" }),
  },
  {
    title: "Inputs",
    pages: pages("components", {
      button: "Button", "button-group": "Button group", "floating-action-button": "Floating action button", "text-field": "Text field", "number-field": "Number field", select: "Select", autocomplete: "Autocomplete", checkbox: "Checkbox", "radio-group": "Radio group", switch: "Switch",
      slider: "Slider", rating: "Rating", "toggle-button": "Toggle button", "transfer-list": "Transfer list", "form-parts": "Form parts",
    }),
  },
  {
    title: "Display",
    pages: pages("components", {
      avatar: "Avatar", badge: "Badge", chip: "Chip", divider: "Divider", "image-list": "Image list", list: "List", masonry: "Masonry", table: "Table", timeline: "Timeline", tooltip: "Tooltip",
      typography: "Typography", "svg-icon": "SvgIcon",
    }),
  },
  {
    title: "Feedback",
    pages: pages("components", { alert: "Alert", backdrop: "Backdrop", dialog: "Dialog", progress: "Progress", skeleton: "Skeleton", snackbar: "Snackbar" }),
  },
  {
    title: "Surfaces",
    pages: pages("components", { accordion: "Accordion", card: "Card", paper: "Paper" }),
  },
  {
    title: "Navigation",
    pages: pages("components", {
      "app-bar": "App bar", "bottom-navigation": "Bottom navigation", breadcrumbs: "Breadcrumbs", drawer: "Drawer", menu: "Menu", menubar: "Menubar", pagination: "Pagination",
      scaffold: "Scaffold", "speed-dial": "Speed dial", stepper: "Stepper", tabs: "Tabs",
    }),
  },
  {
    title: "Data and dates",
    pages: pages("components", { "data-grid": "Data grid", "tree-view": "Tree view", "date-picker": "Date picker", "time-picker": "Time picker", calendar: "Calendar", clock: "Clock" }),
  },
  {
    title: "Charts",
    pages: pages("components", {
      charts: "All charts", "bar-chart": "Bar chart", "line-chart": "Line and area chart", "pie-chart": "Pie chart", "scatter-chart": "Scatter chart",
      "radar-chart": "Radar chart", gauge: "Gauge", sparkline: "Sparkline",
    }),
  },
  {
    title: "Tools",
    pages: pages("components", { transitions: "Transitions", popover: "Popover", modal: "Modal" }),
  },
];
export const SECTIONS: NavigationSection[] = ALL.filter((section) => section.pages.length);
