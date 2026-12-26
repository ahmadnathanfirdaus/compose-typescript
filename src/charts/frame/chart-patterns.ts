import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { LocalChart, seriesModifier } from "./chart-context.ts";
import { tileOf } from "./pattern-look.ts";

/** Internal: the patterns that shapes and samples refer to, see pattern-look.ts. */
export const ChartPatterns = (): void => {
  const scope = LocalChart.current;
  const tiles = scope.model.series.flatMap((series) => { const tile = tileOf(scope, series); return tile ? [{ series, tile }] : []; });
  if (!tiles.length) return;
  Element("svg", { attrs: { "data-k-patterns": "", "aria-hidden": "true" } }, () => {
    for (const { series, tile } of tiles) key(series.id, () => {
      Element("pattern", { modifier: seriesModifier(scope, series), attrs: { id: `${scope.id}-${series.index}`, width: 8, height: 8, patternUnits: "userSpaceOnUse" } }, () => {
        // A paler area of the color below, so the shape is still seen as one.
        Element("rect", { attrs: { width: 8, height: 8, fill: "currentColor", "fill-opacity": 0.3 } });
        Element("path", { attrs: { d: tile.d, fill: "none", stroke: "currentColor", "stroke-width": tile.width, "stroke-linecap": tile.isDotted ? "round" : null } });
      });
    });
  });
};
