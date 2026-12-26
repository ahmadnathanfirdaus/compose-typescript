import { copyTheme } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import { docsTheme } from "../theme.ts";

/** The pages in the colors of Compose UI. */
export const colorsOfComposeUi = {
  text: () => Colors.onSurface, quiet: () => Colors.muted, line: () => Colors.outline, soft: () => Colors.surfaceVariant, stage: () => Colors.surface,
  accent: () => Colors.primary, link: () => Colors.primaryText, good: () => Colors.success, bad: () => Colors.error,
};
export const composeUiDocsTheme = copyTheme(docsTheme, { colors: colorsOfComposeUi });
