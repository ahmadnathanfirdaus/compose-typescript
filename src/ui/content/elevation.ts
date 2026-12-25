/** Height above the page, 0 to 5, or a CSS shadow of your own. */
export type Elevation = 0 | 1 | 2 | 3 | 4 | 5 | (string & {});

const SHADOWS = [
  undefined,
  "0 1px 2px light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.5))",
  "0 2px 6px light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.5))",
  "0 4px 12px light-dark(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.55))",
  "0 6px 18px light-dark(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.6))",
  "0 10px 28px light-dark(rgb(0 0 0 / 0.22), rgb(0 0 0 / 0.65))",
] as const;
export const shadowOf = (elevation: Elevation = 0): string | undefined =>
  typeof elevation === "number" ? SHADOWS[elevation] : elevation;
