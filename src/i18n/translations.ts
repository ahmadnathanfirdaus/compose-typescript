import { mutableStateOf } from "../runtime/state.ts";
import type { Resources } from "./string-resources.ts";

/** `() => import("./values-en/strings.json")` */
export type TranslationLoader<T = Resources> = () => Promise<{ default: T }>;

/** Texts of one createStringResources() that are downloaded for the language they are needed in. */
interface LazyTexts {
  /** undefined when they are there, or belong to another language. */
  load(locale: string): Promise<void> | undefined;
}
const all = new Set<LazyTexts>();
/** Languages that a page was shown in or is on its way in. Code that comes later needs its texts in them too. */
const wanted = new Set<string>();
const underway = new Set<Promise<void>>();

const track = (loading: Promise<void>): Promise<void> => {
  underway.add(loading);
  const done = () => underway.delete(loading);
  loading.then(done, done);
  return loading;
};
const missing = (locale: string): Promise<void>[] => [...all].flatMap((texts) => texts.load(locale) ?? []);

export const hasTranslations = (locale: string): boolean => {
  wanted.add(locale);
  return missing(locale).length === 0;
};

/**
 * Downloads the texts of a language, as far as they are not in the code already. Pages and lazyComposable() do this by themselves. For
 * tests, and for code that uses getString() in a language that no page has been shown in.
 */
export const loadTranslations = async (locale: string): Promise<void> => {
  wanted.add(locale);
  await Promise.all(missing(locale));
};

/** For code that arrived just now. A text that cannot be downloaded shows in the language that is there. */
export const settleTranslations = async (): Promise<void> => {
  await Promise.allSettled(underway);
};

const DEFAULT = "";

/** The texts of each language: those that are in the code, and those that were downloaded. */
export const createTexts = (usual: Resources | TranslationLoader, translations: Record<string, Resources | TranslationLoader>): ((locale: string) => Resources) => {
  const ready = new Map<string, Resources>();
  const loaders = new Map<string, TranslationLoader>();
  const loading = new Map<string, Promise<void>>();
  /** Read by whoever was too early, and changed when the texts are there. */
  const arrived = mutableStateOf(0);
  for (const [name, texts] of [[DEFAULT, usual], ...Object.entries(translations)] as const) {
    if (typeof texts === "function") loaders.set(name, texts);
    else ready.set(name, texts);
  }
  const nameOf = (locale: string) => (Object.hasOwn(translations, locale) ? locale : DEFAULT);

  const load = (locale: string): Promise<void> | undefined => {
    const name = nameOf(locale);
    if (ready.has(name)) return undefined;
    if (!loading.has(name)) {
      loading.set(name, track(loaders.get(name)!().then(
        (module) => {
          ready.set(name, module.default);
          arrived.value++;
        },
        (error) => {
          loading.delete(name);
          throw error;
        },
      )));
    }
    return loading.get(name);
  };
  if (loaders.size) {
    all.add({ load });
    // Whoever needs them reports a failure.
    for (const locale of wanted) load(locale)?.catch(() => {});
  }

  return (locale) => {
    const own = ready.get(nameOf(locale));
    if (own) return own;
    void arrived.value;
    const other = ready.get(DEFAULT);
    if (!other) throw new Error(`The texts for "${locale}" are not there yet. Call \`await loadTranslations("${locale}")\` first.`);
    return other;
  };
};
