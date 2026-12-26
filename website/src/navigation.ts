/** Every page in reading order. The side navigation, "previous" and "next", and the contents page follow this list. */
export interface PageLink {
  /** Path on the site, which is also the place of its text: "/docs/state" is content/docs/state.md. */
  path: string;
  /** Short name for the navigation. */
  label: string;
}
export interface NavigationSection {
  title: string;
  pages: PageLink[];
}

const pages = (folder: string, entries: Record<string, string>): PageLink[] =>
  Object.entries(entries).map(([slug, label]) => ({ path: `/${folder}/${slug}`, label }));

export const SECTIONS: NavigationSection[] = [
  { title: "Start", pages: pages("docs", { "getting-started": "Getting started", compose: "Coming from Compose", browsers: "Browsers and limits" }) },
  { title: "Concepts", pages: pages("docs", { composables: "Composables", state: "State and effects", styling: "Modifiers and theme" }) },
  {
    title: "Building an app",
    pages: pages("docs", {
      pages: "Pages and data", rendering: "Rendering and code size", architecture: "ViewModels and layers", networking: "Networking", languages: "Languages",
      pwa: "Installable apps", errors: "Errors", logging: "Logging", testing: "Testing",
    }),
  },
  {
    title: "Building screens",
    pages: pages("docs", {
      lists: "Lists and tables", motion: "Gestures and transitions", dates: "Dates and times", files: "Files and images", media: "Video and audio",
      devices: "Permissions and devices",
    }),
  },
  {
    title: "Basic components",
    pages: pages("components", { "basic-text": "Text and fields", "basic-choices": "Buttons and choices", "basic-overlays": "Overlays and tables" }),
  },
  {
    title: "Components",
    pages: [
      { path: "/components", label: "All components" },
      ...pages("components", {
        layout: "Layout", text: "Text", buttons: "Buttons and links", surfaces: "Cards, chips, badges", media: "Images and icons",
        "text-fields": "Text fields", choices: "Choices and sliders", search: "Search and suggestions", dates: "Date and time pickers",
        scaffold: "Page frame", navigation: "Navigation and tabs", dialogs: "Dialogs and sheets", menus: "Menus and tooltips",
        feedback: "Loading and messages", lists: "Lazy lists and pagers", tables: "Tables", gestures: "Drag, swipe, pull", animation: "Animation",
        files: "Files and uploads", "image-tools": "Image tools", video: "Video", audio: "Audio", devices: "Permissions and camera", composition: "Effects and providers",
      }),
    ],
  },
];

export const ALL_PAGES: PageLink[] = SECTIONS.flatMap((section) => section.pages);

export const neighboursOf = (path: string): { previous?: PageLink; next?: PageLink } => {
  const at = ALL_PAGES.findIndex((page) => page.path === path);
  return at < 0 ? {} : { previous: ALL_PAGES[at - 1], next: ALL_PAGES[at + 1] };
};
