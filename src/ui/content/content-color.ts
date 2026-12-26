import { Colors, type ColorRole } from "../theme/theme.ts";

const ON: Partial<Record<ColorRole, ColorRole>> = {
  background: "onSurface", surface: "onSurface", surfaceRaised: "onSurface", key: "onSurface", well: "onSurface", tray: "onSurface", selected: "onSurface",
  surfaceVariant: "onSurface", surfaceContainer: "onSurface", surfaceContainerHigh: "onSurface",
  primary: "onPrimary", secondary: "onSecondary", error: "onError", success: "onSuccess", warning: "onWarning", inverseSurface: "onInverseSurface",
  primaryContainer: "onPrimaryContainer", secondaryContainer: "onSecondaryContainer",
  errorContainer: "onErrorContainer", successContainer: "onSuccessContainer", warningContainer: "onWarningContainer",
};
/** The text color that belongs on a theme color. Undefined for a color from outside the theme. */
export const contentColorFor = (color: string): string | undefined => {
  const role = (Object.keys(ON) as ColorRole[]).find((r) => Colors[r] === color);
  return role && Colors[ON[role]!];
};
