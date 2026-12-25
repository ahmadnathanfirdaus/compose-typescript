const STRING = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g;
const ADDRESS = /url\([^()"'\\]*\)/gi;

/**
 * Whether this is the value of one declaration and nothing more. Colors and pictures may come from people, and "red; position: fixed"
 * would otherwise bring a second one along. Browsers check this themselves for inline styles, but text for a style sheet or HTML has no such check.
 */
export const isSingleValue = (value: string): boolean => {
  if (!/[;"'()\\]|\/\*/.test(value)) return true;
  const rest = value.replace(STRING, "").replace(ADDRESS, "");
  if (/["']|\/\*|\\$/.test(rest)) return false; // what follows would become part of it
  let depth = 0;
  for (const c of rest) {
    if (c === "(") depth++;
    else if (c === ")" && --depth < 0) return false;
    else if (c === ";" && !depth) return false;
  }
  return depth === 0;
};
