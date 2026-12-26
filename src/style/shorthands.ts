/** Properties that set several others, such as "border" and "border-top-color". */
const SHORT = new Set([
  "animation", "background", "border", "border-block", "border-block-end", "border-block-start", "border-bottom", "border-color", "border-image",
  "border-inline", "border-inline-end", "border-inline-start", "border-left", "border-right", "border-style", "border-top", "border-width", "column-rule",
  "flex", "font", "grid", "grid-area", "grid-column", "grid-row", "inset", "inset-block", "inset-inline", "list-style", "margin", "margin-block",
  "margin-inline", "mask", "offset", "outline", "overflow", "overscroll-behavior", "padding", "padding-block", "padding-inline", "text-decoration", "transition",
]);
/** Share the beginning of their name with a short property, but are not a part of it. */
const APART = /^(border-(.+-)?radius|border-(collapse|spacing)|flex-(direction|wrap|flow)|outline-offset|overflow-(wrap|anchor|clip-margin)|grid-(auto|template).*)$/;

export const isShorthand = (property: string): boolean => SHORT.has(property);
/** true for "padding" and "padding-left": setting the first one sets the second one too. */
export const includesProperty = (short: string, long: string): boolean => SHORT.has(short) && long.startsWith(`${short}-`) && !APART.test(long);

/**
 * How many properties of a chain can stand above this one: 0 for "border", 2 for "border-top-color". Each property is a class of
 * its own, so without this the order of the rules in the page would decide between "border" and "border-color".
 */
export const depthOf = (property: string): number => {
  let depth = 0;
  for (let i = property.indexOf("-"); i > 0; i = property.indexOf("-", i + 1)) if (includesProperty(property.slice(0, i), property)) depth++;
  return depth;
};
