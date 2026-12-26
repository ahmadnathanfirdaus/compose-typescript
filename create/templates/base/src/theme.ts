import { composeUiTheme } from "compose-typescript/ui";

/** The colors of the whole app. A page follows the light or dark setting of the device. */
export const theme = composeUiTheme({
  colors: {
    background: { light: "#fbfbfd", dark: "#111318" },
    surface: { light: "#ffffff", dark: "#191c23" },
    surfaceVariant: { light: "#eef0f6", dark: "#242833" },
    onSurface: { light: "#1a1c23", dark: "#e5e7ee" },
    muted: { light: "#575c6b", dark: "#a5abbb" },
    outline: { light: "#d3d7e2", dark: "#3b4150" },
    primary: { light: "#2f4bc7", dark: "#adbcff" },
    onPrimary: { light: "#ffffff", dark: "#0d1c5e" },
    secondary: { light: "#1a1c23", dark: "#e5e7ee" },
    onSecondary: { light: "#ffffff", dark: "#111318" },
    error: { light: "#b3261e", dark: "#ffb4ab" },
    success: { light: "#1b7a43", dark: "#7fd6a0" },
  },
});
