import { materialTheme } from "compose-typescript/material";
import roboto from "@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2?font";

/**
 * The look of the whole app. One value for a color is enough: its lighter and darker tone, and the text on it, follow from it.
 * Everything else can be changed here too: text, corners, `density: "compact"`, or one kind of component.
 */
export const theme = materialTheme({
  colors: { primary: { light: "#00695c", dark: "#80cbc4" } },
  fonts: { body: { family: "Roboto", files: [roboto] } },
});
