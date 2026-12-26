import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { ChartSeriesInfo } from "../data/chart-model.ts";
import type { ChartScope } from "./chart-context.ts";

/**
 * When a series has a pattern besides its color. "contrast" is for people who asked for more contrast, for contrast themes, and for print,
 * where colors may be gray.
 */
export type ChartPatternUse = "contrast" | "always" | "none";

/** What is drawn over a paler area of the color. The first one is a whole area. */
const TILES: readonly (string | null)[] = [
  null, "M-2,2L2,-2M0,8L8,0M6,10L10,6", "M-2,6L2,10M0,0L8,8M6,-2L10,2", "M2,2h.01M6,6h.01", "M0,4H8M4,0V8", "M0,4H8", "M4,0V8", "M0,0L8,8M8,0L0,8",
];
const DOTS = 3;
/** The same order for lines, which have no area. */
const DASHES = ["none", "8 4", "2 4", "12 4 2 4", "4 4", "14 5", "8 3 2 3 2 3", "2 7"];
const WIDTH = 2;

/** Colors begin again after the eighth. Then the pattern is one further, so two series of the same color are never the same. */
const numberOf = ({ index }: ChartSeriesInfo): number => (index + Math.floor(index / TILES.length)) % TILES.length;
const patternUseOf = ({ props: { patterns = "none" } }: ChartScope, series: ChartSeriesInfo): ChartPatternUse => (typeof patterns === "function" ? patterns(series) : patterns);

/** Internal: for everything that belongs to a series. CSS decides when the pattern takes the place of the color. */
export const patternModifier = (scope: ChartScope, series: ChartSeriesInfo): ModifierChain => {
  const use = patternUseOf(scope, series);
  if (use === "none" || (use === "contrast" && series.count < 2)) return Modifier;
  const number = numberOf(series);
  return Modifier.attr("data-k-patterned", use).style({ "--k-pattern": TILES[number] ? `url(#${scope.id}-${series.index})` : "currentColor", "--k-dash": DASHES[number] });
};

export interface PatternTile {
  d: string;
  width: number;
  isDotted: boolean;
}
/** What to draw for a series, or null when it has no pattern or a whole area. */
export const tileOf = (scope: ChartScope, series: ChartSeriesInfo): PatternTile | null => {
  const use = patternUseOf(scope, series);
  if (use === "none" || (use === "contrast" && series.count < 2)) return null;
  const number = numberOf(series);
  const d = TILES[number];
  return d === null ? null : { d, width: number === DOTS ? WIDTH * 1.6 : WIDTH, isDotted: number === DOTS };
};
