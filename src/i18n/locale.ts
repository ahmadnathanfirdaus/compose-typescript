import { compositionLocalOf } from "../runtime/composition-local.ts";

export interface I18nConfig {
  /** Supported languages. The first is the default and has no URL prefix. */
  locales: string[];
}
export const DEFAULT_I18N: I18nConfig = { locales: ["en"] };

export const LocalLocale = compositionLocalOf<string>(() => DEFAULT_I18N.locales[0]);

/** Language of the current page, e.g. "en" or "id". */
export const rememberLocale = (): string => LocalLocale.current;

/** "/en/services" becomes { locale: "en", path: "/services" } */
export const splitLocale = (path: string, { locales }: I18nConfig): { locale: string; path: string } => {
  const [, first, ...rest] = path.split("/");
  return locales.indexOf(first) > 0
    ? { locale: first, path: `/${rest.join("/")}` }
    : { locale: locales[0], path };
};

/** Inverse of splitLocale: "/services" in "en" becomes "/en/services". */
export const joinLocale = (path: string, locale: string, { locales }: I18nConfig): string =>
  locale === locales[0] ? path : `/${locale}${path === "/" ? "" : path}`;
