export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

/** One text per plural category of the language, e.g. { "one": "%d friend", "other": "%d friends" }. */
export type PluralForms = { other: string } & { [C in PluralCategory]?: string };

type OnlyOther = "id" | "ms" | "jv" | "ja" | "ko" | "zh" | "vi" | "th" | "lo" | "my" | "km";
type OneAndOther = "en" | "nl" | "de" | "es" | "it" | "pt" | "fr" | "sv" | "da" | "nb" | "fi" | "et" | "tr" | "el" | "hu" | "bg" | "hi" | "bn";
type OneFewMany = "ru" | "uk" | "pl" | "cs" | "sk" | "lt" | "be";

/**
 * Categories a translation must have. Known languages follow their own rules, because Indonesian needs one form
 * where English needs two. Others need at least the forms of the default language.
 */
type RequiredCategories<Locale, Default> =
  Locale extends `${infer Language}-${string}` ? RequiredCategories<Language, Default>
  : Locale extends OnlyOther ? "other"
  : Locale extends OneAndOther ? "one" | "other"
  : Locale extends OneFewMany ? "one" | "few" | "many" | "other"
  : Locale extends "ar" ? PluralCategory
  : "other" | (keyof Default & PluralCategory);

export type TranslatedPlural<Locale, Default> =
  { [C in RequiredCategories<Locale, Default>]: string } & { [C in PluralCategory]?: string };

const rules = new Map<string, Intl.PluralRules>();

/** The text for `quantity` by the plural rules of the language. */
export const selectPlural = (forms: PluralForms, locale: string, quantity: number): string => {
  let rule = rules.get(locale);
  if (!rule) rules.set(locale, (rule = new Intl.PluralRules(locale)));
  return forms[rule.select(quantity)] ?? forms.other;
};
