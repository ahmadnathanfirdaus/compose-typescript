import { Elevation } from "../theme/theme.ts";

const SHADOWS = [undefined, Elevation.level1, Elevation.level2, Elevation.level3, Elevation.level4, Elevation.level5] as const;
export const shadowOf = (elevation: Elevation = 0): string | undefined =>
  typeof elevation === "number" ? SHADOWS[elevation] : elevation;
