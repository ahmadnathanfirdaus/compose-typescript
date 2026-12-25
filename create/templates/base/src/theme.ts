import type { Theme } from "compose-typescript";

/** The colors of the whole app. A page follows the light or dark setting of the device. */
export const theme: Theme = {
  light: {
    background: "#fbfbfd", surface: "#ffffff", surfaceVariant: "#eef0f6", onSurface: "#1a1c23", muted: "#575c6b", outline: "#d3d7e2",
    primary: "#2f4bc7", onPrimary: "#ffffff", secondary: "#1a1c23", onSecondary: "#ffffff", error: "#b3261e", success: "#1b7a43",
  },
  dark: {
    background: "#111318", surface: "#191c23", surfaceVariant: "#242833", onSurface: "#e5e7ee", muted: "#a5abbb", outline: "#3b4150",
    primary: "#adbcff", onPrimary: "#0d1c5e", secondary: "#e5e7ee", onSecondary: "#111318", error: "#ffb4ab", success: "#7fd6a0",
  },
};
