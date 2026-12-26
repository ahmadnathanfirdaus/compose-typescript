import { widgetCss } from "../../framework.ts";
import { Colors, FontWeights, TextStyles, useMaterialTheme } from "../theme/theme.ts";

const { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing } = TextStyles.body1;
const useBaselineCss = widgetCss("material-baseline", [
  "html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;-webkit-text-size-adjust:100%;text-size-adjust:100%}",
  `body{background:${Colors.backgroundDefault};color:${Colors.textPrimary};font-family:${fontFamily};font-size:${fontSize};font-weight:${fontWeight};` +
    `line-height:${lineHeight};letter-spacing:${letterSpacing};--k-ring:${Colors.primaryText};--k-link:${Colors.primaryText}}`,
  `strong,b{font-weight:${FontWeights.bold}}body::backdrop{background:${Colors.backgroundDefault}}@media print{body{background:#fff}}`,
]);

/**
 * The page as Material wants it: smooth letters, no text that iPhones enlarge by themselves, and the font, text color, and background
 * of the theme, also when another theme says something else about the page. Call it once, in the layout. It adds no element.
 *
 * What browsers disagree on is gone without it too, and so is everything else that a reset does.
 */
export const CssBaseline = (): void => {
  useMaterialTheme();
  useBaselineCss();
};
