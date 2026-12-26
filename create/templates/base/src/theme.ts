import { composeUiTheme } from "compose-typescript/ui";

/**
 * The look of the whole app. One accent is enough: the text on it, the side of buttons, links, and chosen rows follow from it.
 * Everything else can be changed here too: more colors, text, corners, `density: "compact"`, or one kind of component.
 */
export const theme = composeUiTheme({
  colors: { primary: { light: "#2f6bd8", dark: "#7aa7ff" } },
});
