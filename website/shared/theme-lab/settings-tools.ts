/** What the pages to try a theme share: settings that fit into an address, and values as code. */
export type Query = (name: string) => string | null;

/** "#1F5", "1f5fd0", and "#1f5fd0" are colors that people type. The six digits, or null for anything else. */
export const readColor = (text: string): string | null => {
  const digits = /^\s*#?((?:[\da-f]{3}){1,2})\s*$/i.exec(text)?.[1].toLowerCase();
  if (!digits) return null;
  return digits.length === 3 ? digits.replace(/./g, "$&$&") : digits;
};
export const readWholeNumber = (text: string | null, max: number): number | null => {
  const number = Number(text || NaN);
  return Number.isInteger(number) && number >= 0 && number <= max ? number : null;
};

/** Only what differs, e.g. "?accent=1f5fd0&density=compact". Empty for the theme as it comes. */
export const queryOfChanges = <S extends object>(settings: S, defaults: S): string => {
  const changed = (Object.keys(defaults) as (keyof S & string)[]).filter((name) => settings[name] !== defaults[name]);
  return changed.length ? `?${new URLSearchParams(changed.map((name) => [name, String(settings[name])]))}` : "";
};

const write = (value: unknown): string =>
  typeof value === "object" ? `{ ${Object.entries(value!).map(([name, each]) => `${name}: ${write(each)}`).join(", ")} }` : JSON.stringify(value);
/** One line for every option, as people would write them. */
export const writeLines = (options: object, indent: string): string => Object.entries(options).map(([name, value]) => `\n${indent}  ${name}: ${write(value)},`).join("");
