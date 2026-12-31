import { pages, type NavigationSection } from "../shared/navigation.ts";

export const SECTIONS: NavigationSection[] = [
  {
    title: "Start",
    pages: [
      ...pages("docs", { "getting-started": "Getting started" }), { path: "/playground", label: "Playground" },
      ...pages("docs", { "ai-assistants": "AI assistants", compose: "Coming from Compose", react: "Coming from React", svelte: "Coming from Svelte", "moving-from-0-1": "Moving from 0.1", "moving-from-0-3": "From 0.3 to 1.0", versions: "Versions", browsers: "Browsers and limits" }),
    ],
  },
  { title: "Concepts", pages: pages("docs", { composables: "Composables", state: "State and effects", styling: "Modifiers", themes: "Themes" }) },
  {
    title: "Building an app",
    pages: pages("docs", {
      pages: "Pages and data", "share-images": "Share images", rendering: "Rendering and code size", server: "API routes and middleware", "sign-in": "Signing in", architecture: "ViewModels and layers", structure: "Project structure", networking: "Networking", forms: "Forms",
      languages: "Languages", pwa: "Installable apps", embed: "Inside other sites", errors: "Errors", logging: "Logging", testing: "Testing",
    }),
  },
  {
    title: "Building screens",
    pages: pages("docs", {
      lists: "Lists and tables", motion: "Gestures and transitions", dates: "Dates and times", files: "Files and images", "smaller-pictures": "Smaller pictures", media: "Video and audio",
      devices: "Permissions and devices", charts: "Charts", markdown: "Markdown", editor: "Editor", qr: "QR codes",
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
      "dev-panel": "Developer panel", debugging: "Debugging", eslint: "ESLint", "building-blocks": "Building blocks", "component-packages": "Write a component package",
    }),
  },
];
