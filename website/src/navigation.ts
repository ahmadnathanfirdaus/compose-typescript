import { pages, type NavigationSection } from "../shared/navigation.ts";

export const SECTIONS: NavigationSection[] = [
  {
    title: "Start",
    pages: pages("docs", { "getting-started": "Getting started", "ai-assistants": "AI assistants", compose: "Coming from Compose", "moving-from-0-1": "Moving from 0.1", versions: "Versions", browsers: "Browsers and limits" }),
  },
  { title: "Concepts", pages: pages("docs", { composables: "Composables", state: "State and effects", styling: "Modifiers", themes: "Themes" }) },
  {
    title: "Building an app",
    pages: pages("docs", {
      pages: "Pages and data", rendering: "Rendering and code size", architecture: "ViewModels and layers", networking: "Networking", forms: "Forms",
      languages: "Languages", pwa: "Installable apps", errors: "Errors", logging: "Logging", testing: "Testing",
    }),
  },
  {
    title: "Building screens",
    pages: pages("docs", {
      lists: "Lists and tables", motion: "Gestures and transitions", dates: "Dates and times", files: "Files and images", media: "Video and audio",
      devices: "Permissions and devices", charts: "Charts", qr: "QR codes",
    }),
  },
  {
    title: "Components",
    pages: [
      { path: "/components", label: "All components" },
      ...pages("components", {
        layout: "Layout", links: "Links and titles", media: "Images and icons", lists: "Lazy lists and pagers", gestures: "Drag and reorder", animation: "Animation",
        video: "Video", devices: "Camera and screen", composition: "Effects and providers",
      }),
    ],
  },
  {
    title: "Basic components",
    pages: pages("components", {
      "basic-text": "Text and fields", "basic-choices": "Buttons and choices", "basic-selects": "Selects and codes", "basic-overlays": "Overlays and tables", "basic-data-table": "Data table", "basic-dates": "Calendars and clocks",
      "basic-navigation": "Menubars, drawers, pages", "basic-structure": "Steps, trees, people",
    }),
  },
  {
    title: "Packages and tools",
    pages: pages("docs", {
      "dev-panel": "Developer panel", eslint: "ESLint", "building-blocks": "Building blocks", "component-packages": "Write a component package",
    }),
  },
];
