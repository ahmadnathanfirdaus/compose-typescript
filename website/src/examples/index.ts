import { lazyComposable } from "compose-typescript";
import { Skeleton } from "compose-typescript/ui";

/** Room for an example while its code is on the way. Only seen when moving between pages; the exported HTML has the example. */
const placeholder = () => Skeleton({ height: 120 });

/**
 * Every live example. Each one is a file of its own, so a page only downloads the examples it shows. The pages show
 * the text of the same files as their source.
 */
export const examples: Record<string, () => void> = {
  "animation/content": lazyComposable(() => import("./animation/content.ts"), { placeholder }),
  "animation/expandable": lazyComposable(() => import("./animation/expandable.ts"), { placeholder }),
  "animation/shared": lazyComposable(() => import("./animation/shared.ts"), { placeholder }),
  "animation/spring": lazyComposable(() => import("./animation/spring.ts"), { placeholder }),
  "animation/visibility": lazyComposable(() => import("./animation/visibility.ts"), { placeholder }),
  "basic-choices/drawn": lazyComposable(() => import("./basic-choices/drawn.ts"), { placeholder }),
  "basic-choices/tabs": lazyComposable(() => import("./basic-choices/tabs.ts"), { placeholder }),
  "basic-choices/transfer": lazyComposable(() => import("./basic-choices/transfer.ts"), { placeholder }),
  "basic-data-table/orders": lazyComposable(() => import("./basic-data-table/orders.ts"), { placeholder }),
  "basic-dates/calendar": lazyComposable(() => import("./basic-dates/calendar.ts"), { placeholder }),
  "basic-dates/time": lazyComposable(() => import("./basic-dates/time.ts"), { placeholder }),
  "basic-navigation/menubar": lazyComposable(() => import("./basic-navigation/menubar.ts"), { placeholder }),
  "basic-navigation/pages": lazyComposable(() => import("./basic-navigation/pages.ts"), { placeholder }),
  "basic-overlays/menu": lazyComposable(() => import("./basic-overlays/menu.ts"), { placeholder }),
  "basic-overlays/speed-dial": lazyComposable(() => import("./basic-overlays/speed-dial.ts"), { placeholder }),
  "basic-overlays/table": lazyComposable(() => import("./basic-overlays/table.ts"), { placeholder }),
  "basic-selects/city": lazyComposable(() => import("./basic-selects/city.ts"), { placeholder }),
  "basic-selects/code": lazyComposable(() => import("./basic-selects/code.ts"), { placeholder }),
  "basic-structure/files": lazyComposable(() => import("./basic-structure/files.ts"), { placeholder }),
  "basic-structure/steps": lazyComposable(() => import("./basic-structure/steps.ts"), { placeholder }),
  "basic-text/fields": lazyComposable(() => import("./basic-text/fields.ts"), { placeholder }),
  "charts/bars": lazyComposable(() => import("./charts/bars.ts"), { placeholder }),
  "charts/lines": lazyComposable(() => import("./charts/lines.ts"), { placeholder }),
  "charts/own": lazyComposable(() => import("./charts/own.ts"), { placeholder }),
  "charts/points": lazyComposable(() => import("./charts/points.ts"), { placeholder }),
  "charts/round": lazyComposable(() => import("./charts/round.ts"), { placeholder }),
  "charts/small": lazyComposable(() => import("./charts/small.ts"), { placeholder }),
  "composition/error-boundary": lazyComposable(() => import("./composition/error-boundary.ts"), { placeholder }),
  "composition/providers": lazyComposable(() => import("./composition/providers.ts"), { placeholder }),
  "composition/reusable": lazyComposable(() => import("./composition/reusable.ts"), { placeholder }),
  "concepts/derived": lazyComposable(() => import("./concepts/derived.ts"), { placeholder }),
  "concepts/effect": lazyComposable(() => import("./concepts/effect.ts"), { placeholder }),
  "concepts/keys": lazyComposable(() => import("./concepts/keys.ts"), { placeholder }),
  "concepts/modifiers": lazyComposable(() => import("./concepts/modifiers.ts"), { placeholder }),
  "devices/status": lazyComposable(() => import("./devices/status.ts"), { placeholder }),
  "gestures/drop": lazyComposable(() => import("./gestures/drop.ts"), { placeholder }),
  "gestures/reorder": lazyComposable(() => import("./gestures/reorder.ts"), { placeholder }),
  "home/counter": lazyComposable(() => import("./home/counter.ts"), { placeholder }),
  "layout/box": lazyComposable(() => import("./layout/box.ts"), { placeholder }),
  "layout/canvas": lazyComposable(() => import("./layout/canvas.ts"), { placeholder }),
  "layout/constraints": lazyComposable(() => import("./layout/constraints.ts"), { placeholder }),
  "layout/custom": lazyComposable(() => import("./layout/custom.ts"), { placeholder }),
  "layout/grid": lazyComposable(() => import("./layout/grid.ts"), { placeholder }),
  "layout/row-and-column": lazyComposable(() => import("./layout/row-and-column.ts"), { placeholder }),
  "links/kinds": lazyComposable(() => import("./links/kinds.ts"), { placeholder }),
  "lists/grids": lazyComposable(() => import("./lists/grids.ts"), { placeholder }),
  "lists/lazy-column": lazyComposable(() => import("./lists/lazy-column.ts"), { placeholder }),
  "lists/pager": lazyComposable(() => import("./lists/pager.ts"), { placeholder }),
  "media/icons": lazyComposable(() => import("./media/icons.ts"), { placeholder }),
  "media/image": lazyComposable(() => import("./media/image.ts"), { placeholder }),
  "qr/code": lazyComposable(() => import("./qr/code.ts"), { placeholder }),
  "video/own-controls": lazyComposable(() => import("./video/own-controls.ts"), { placeholder }),
};
