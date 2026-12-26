/** What the colors are for, in groups. Their values are read from the theme. A test fails when a color of the theme is missing here. */
export const COLOR_GROUPS: { title: string; text: string; colors: Record<string, string> }[] = [
  {
    title: "Surfaces", text: "What other things lie on.",
    colors: {
      background: "The page", surface: "Plates: cards, bars, lists", surfaceRaised: "What lies above the page: menus, dialogs, sheets", surfaceVariant: "A quiet area on a plate, such as the head of a table",
      surfaceContainer: "A little stronger than `surface`", surfaceContainerHigh: "Stronger again", inverseSurface: "Messages and tooltips, light on dark pages", scrim: "The shade behind a dialog",
    },
  },
  {
    title: "Text and lines", text: "What is read, and what separates.",
    colors: {
      onSurface: "Text", muted: "Quieter text", onInverseSurface: "Text on `inverseSurface`", outline: "Lines between things", outlineVariant: "Weaker lines", controlOutline: "The edge of fields and checkboxes, which has to be seen",
    },
  },
  {
    title: "Accent", text: "One color, for the main action, what is on, and what is chosen. Give `primary`, and the others follow.",
    colors: {
      primary: "The main key", onPrimary: "Text on it", primaryEdge: "Its side", primaryText: "The accent as text", primaryContainer: "What is on, such as a toggle button", onPrimaryContainer: "Text on that",
      selected: "A chosen row or item", inversePrimary: "The accent as text on `inverseSurface`",
    },
  },
  {
    title: "Keys and wells", text: "What can be pressed, and what takes something in.",
    colors: {
      key: "Keys that are not the main one", keyEdge: "Their side", well: "Fields and checkboxes", tray: "The place of tabs and segments", off: "A switch that is off, and the rest of a slider", thumb: "The key on a switch or slider",
    },
  },
  {
    title: "Second color", text: "Only where an app needs one more.",
    colors: { secondary: "The text color, unless you change it", onSecondary: "Text on it", secondaryContainer: "A tint of it", onSecondaryContainer: "Text on that" },
  },
  {
    title: "Meaning", text: "Never the only sign: say it in words too.",
    colors: {
      error: "What went wrong", onError: "Text on it", errorContainer: "Behind a message about it", onErrorContainer: "Text on that", success: "What went well", onSuccess: "Text on it", successContainer: "Behind a message about it",
      onSuccessContainer: "Text on that", warning: "What needs attention", onWarning: "Text on it", warningContainer: "Behind a message about it", onWarningContainer: "Text on that",
    },
  },
];
