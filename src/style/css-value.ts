const STRING = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g;
const ADDRESS = /url\([^()"'\\]*\)/gi;
const withoutTexts = (value: string): string => value.replace(STRING, "").replace(ADDRESS, "");

/**
 * Whether this is the value of one declaration and nothing more. Colors and pictures may come from people, and "red; position: fixed"
 * would otherwise bring a second one along. Browsers check this themselves for inline styles, but text for a style sheet or HTML has no such check.
 */
export const isSingleValue = (value: string): boolean => {
  if (!/[;"'()\\]|\/\*/.test(value)) return true;
  const rest = withoutTexts(value);
  if (/["']|\/\*|\\$/.test(rest)) return false; // what follows would become part of it
  let depth = 0;
  for (const c of rest) {
    if (c === "(") depth++;
    else if (c === ")" && --depth < 0) return false;
    else if (c === ";" && !depth) return false;
  }
  return depth === 0;
};

/** "<" could end the style element of a page. In CSS this is another way to write it. */
export const escapeCss = (text: string): string => text.replace(/</g, "\\3c ");

/** For values that end up in a style sheet as they are, such as those of a theme. */
export const checkedValue = (name: string, value: string): string => {
  if (!isSingleValue(value) || /[{}]/.test(withoutTexts(value))) throw new Error(`Invalid CSS value for ${name}: ${value}`);
  return escapeCss(value);
};
