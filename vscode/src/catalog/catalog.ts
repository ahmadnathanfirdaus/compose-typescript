import data from "./catalog.generated.json";

/** One argument of a composable, in order. */
export interface Parameter {
  /** "content" is what goes inside, "options" an object, and "value" anything else. */
  kind: "content" | "options" | "value";
  optional?: boolean;
  /** For a value: what to write there until people change it. */
  text?: string;
  /** For options: `modifier` is one of them. */
  modifier?: boolean;
  /** For options: those that have to be there, written out. */
  required?: string;
}
export interface Composable {
  from: string;
  /** Address on the website, without the domain. */
  page?: string;
  /** Not there for composables that return a value. */
  parameters?: Parameter[];
  doc?: string;
}
export interface ModifierMethod {
  name: string;
  signature: string;
  /** Arguments to start from. */
  start?: string;
  doc: string;
}

const SITE = "https://ahmadnathanfirdaus.github.io/compose-typescript";

const composables = data.composables as Record<string, Composable>;
export const composableOf = (name: string): Composable | undefined => (Object.hasOwn(composables, name) ? composables[name] : undefined);
export const allComposables = (): [string, Composable][] => Object.entries(composables);
export const MODIFIERS = data.modifiers as ModifierMethod[];
/** The colors of Compose UI: one value, or one for light and one for dark. Others are named as `var(--ui-colors-...)`. */
export const UI_COLORS = data.colors as unknown as Record<string, string | [string, string]>;
/** The templates of `npm create compose-typescript`, with what each is for. */
export const TEMPLATES = data.templates as Record<string, string>;

const entriesByName = new Map<string, { value?: string; type?: string }>();
const note = (record: Record<string, string>, kind: "value" | "type"): void => {
  for (const [from, names] of Object.entries(record)) for (const name of names.split(" ")) entriesByName.set(name, { ...entriesByName.get(name), [kind]: from });
};
/** Where a public name is imported from, or undefined for anything else. */
export const entryOf = (name: string, kind: "value" | "type" = "value"): string | undefined => {
  if (!entriesByName.size) {
    note(data.others, "value");
    note(data.types, "type");
  }
  return kind === "value" ? (composableOf(name)?.from ?? entriesByName.get(name)?.value) : entriesByName.get(name)?.type;
};

export const isUi = (from: string): boolean => /^compose-typescript\/ui(\/|$)/.test(from);
export const pageOf = ({ page, from }: Composable): string => `${SITE}${page ?? (isUi(from) ? "/ui/" : "/")}`;
