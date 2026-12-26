import { pages, type NavigationSection } from "../../shared/navigation.ts";

export const SECTIONS: NavigationSection[] = [
  { title: "Start", pages: pages("guide", { "getting-started": "Getting started", relief: "Relief, the look", accessibility: "For everybody" }) },
  {
    title: "Make it yours",
    pages: [
      ...pages("guide", { changing: "Change everything" }),
      { path: "/theme", label: "Try a theme" },
      { path: "/tokens", label: "Tokens" },
      ...pages("guide", { "own-components": "Components of your own", words: "Words and languages" }),
    ],
  },
  {
    title: "Buttons",
    pages: [
      { path: "/components", label: "All components" },
      ...pages("components", {
        button: "Button", "toggle-button": "Toggle button", "segmented-button": "Segmented button", "button-group": "Button group, split button",
        "floating-action-button": "Floating action button",
      }),
    ],
  },
  {
    title: "Fields and choices",
    pages: pages("components", {
      "text-field": "Text field", checkbox: "Checkbox", switch: "Switch", "radio-group": "Radio group", select: "Select", autocomplete: "Autocomplete",
      "search-bar": "Search bar", slider: "Slider", "number-stepper": "Number stepper", "otp-field": "Code field", rating: "Rating",
      "date-picker": "Date picker", "time-picker": "Time picker", "file-upload": "File upload",
    }),
  },
  {
    title: "Content",
    pages: pages("components", {
      text: "Text", list: "List", card: "Card and surface", chip: "Chip", badge: "Badge", avatar: "Avatar", divider: "Divider", table: "Table",
      "data-table": "Data table", "tree-view": "Tree", timeline: "Timeline", "code-block": "Code and keys", "empty-state": "Empty state",
      carousel: "Carousel", "infinite-list": "Infinite list",
    }),
  },
  {
    title: "Charts",
    pages: pages("components", {
      charts: "All charts", "bar-chart": "Bar chart", "line-chart": "Line and area chart", "pie-chart": "Pie chart", "scatter-chart": "Scatter chart",
      "radar-chart": "Radar chart", gauge: "Gauge", sparkline: "Sparkline",
    }),
  },
  {
    title: "Frame and navigation",
    pages: pages("components", {
      scaffold: "Scaffold and bars", "navigation-bar": "Navigation bar and rail", "navigation-drawer": "Navigation drawer", tabs: "Tabs", accordion: "Accordion",
      breadcrumbs: "Breadcrumbs", stepper: "Stepper",
    }),
  },
  {
    title: "Above the page",
    pages: pages("components", { dialog: "Dialog", "bottom-sheet": "Bottom sheet", menu: "Menu", "context-menu": "Context menu", tooltip: "Tooltip and popup" }),
  },
  {
    title: "Waiting and messages",
    pages: pages("components", { progress: "Progress", skeleton: "Skeleton", "ui-state": "Loading, failed, empty", snackbar: "Snackbar", "permission-gate": "Permission gate" }),
  },
  {
    title: "Gestures and media",
    pages: pages("components", {
      "pull-to-refresh": "Pull to refresh", "swipe-to-dismiss": "Swipe to dismiss", "video-player": "Video player", "audio-player": "Audio player",
      "image-tools": "Image tools", "qr-scanner": "QR scanner",
    }),
  },
];
