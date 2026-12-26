import type { Content } from "../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../runtime/composition-local.ts";
import { remember } from "../runtime/remember.ts";

export interface TextStyle {
  fontFamily?: string;
  fontSize?: string;
  /** A string is a token of a theme, as in theme.text.title. */
  fontWeight?: number | string;
  lineHeight?: number | string;
  letterSpacing?: string;
}

/** The style of texts that do not bring one. Empty unless something above provides it. */
export const LocalTextStyle = compositionLocalOf<TextStyle>(() => ({}));
/** The color of texts and icons that do not bring one. Undefined takes the color of the page. */
export const LocalContentColor = compositionLocalOf<string | undefined>(() => undefined);

/**
 * Merges with the style from further up: `ProvideTextStyle({ fontWeight: 700 }, ...)` keeps the size. It adds no element. Another
 * style runs the texts that use it again; other values for the same token of a theme do not.
 */
export const ProvideTextStyle = (style: TextStyle, content: Content): void => {
  const merged = { ...LocalTextStyle.current, ...style };
  // The same object while nothing in it is different, or every text would run again each time.
  const kept = remember(JSON.stringify(merged), () => merged);
  CompositionLocalProvider([LocalTextStyle.provides(kept)], content);
};
