import { LocalLocale } from "./locale.ts";
import { createTexts, type TranslationLoader } from "./translations.ts";
import { selectPlural, type PluralForms, type TranslatedPlural } from "./plural-forms.ts";

type Args = (string | number)[];

/** Fills %s, %d, and positional %1$s, like strings.xml on Android. */
export const formatString = (template: string, args: Args): string => {
  let next = 0;
  return template.replace(/%%|%(?:(\d+)\$)?[sd]/g, (token, position?: string) => {
    if (token === "%%") return "%";
    const value = args[position ? Number(position) - 1 : next++];
    return value === undefined ? token : String(value);
  });
};

type Resource = string | readonly string[] | PluralForms;
export type Resources = Record<string, Resource>;

type KeysOf<T, Kind> = { [K in keyof T]: T[K] extends Kind ? K : never }[keyof T] & string;

/** Every key of the default language, with the same kind of value. */
type Translation<T, Locale> = {
  [K in keyof T]: T[K] extends string ? string
    : T[K] extends readonly string[] ? readonly string[]
    : TranslatedPlural<Locale, T[K]>;
};

/** The *Resource functions are for composables and follow the language of the page; the others work anywhere. */
export interface StringResources<T extends Resources> {
  stringResource: (key: KeysOf<T, string>, ...args: Args) => string;
  getString: (locale: string, key: KeysOf<T, string>, ...args: Args) => string;
  /**
   * Picks the form for `quantity`: pluralStringResource("friends", 3) with { "one": "%d friend", "other": "%d friends" }.
   * Without further arguments the quantity itself fills the text.
   */
  pluralStringResource: (key: KeysOf<T, PluralForms>, quantity: number, ...args: Args) => string;
  getPluralString: (locale: string, key: KeysOf<T, PluralForms>, quantity: number, ...args: Args) => string;
  stringArrayResource: (key: KeysOf<T, readonly string[]>) => readonly string[];
  getStringArray: (locale: string, key: KeysOf<T, readonly string[]>) => readonly string[];
}

/**
 * Combines the strings.json of every language. A key or plural form that is not translated yet becomes a TypeScript error in
 * `translations`. With `() => import("./values-en/strings.json")` a language is only downloaded by those who read it.
 */
export const createStringResources = <T extends Resources, Locale extends string>(config: {
  default: T | TranslationLoader<T>;
  translations: { [L in Locale]: NoInfer<Translation<T, L>> | TranslationLoader<NoInfer<Translation<T, L>>> };
}): StringResources<T> => {
  const textsOf = createTexts(config.default, config.translations as Record<string, Resources | TranslationLoader>);
  const find = (locale: string, key: string) => textsOf(locale)[key];

  const getString = (locale: string, key: string, ...args: Args) => formatString(find(locale, key) as string, args);
  const getPluralString = (locale: string, key: string, quantity: number, ...args: Args) =>
    formatString(selectPlural(find(locale, key) as PluralForms, locale, quantity), args.length ? args : [quantity]);
  const getStringArray = (locale: string, key: string) => find(locale, key) as readonly string[];

  return {
    getString,
    getPluralString,
    getStringArray,
    stringResource: (key, ...args) => getString(LocalLocale.current, key, ...args),
    pluralStringResource: (key, quantity, ...args) => getPluralString(LocalLocale.current, key, quantity, ...args),
    stringArrayResource: (key) => getStringArray(LocalLocale.current, key),
  };
};
