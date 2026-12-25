import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Box, type BoxProps } from "./box.ts";

export interface BoxConstraints {
  /** Width available to the content, in px. */
  maxWidth: number;
  /** Infinity, unless measureHeight is on. */
  maxHeight: number;
}
export interface BoxWithConstraintsProps extends BoxProps {
  /** What exported HTML and the first render assume. The default fits a phone, where a late change is most noticeable. */
  initial?: Partial<BoxConstraints>;
  /** Report the height too. The box then needs a height of its own, because the content no longer gives it one. */
  measureHeight?: boolean;
}

/**
 * Content that depends on the space it gets. It is composed for `initial` first, and again once the size is known.
 *
 * Use it only to show different things. To arrange the same things differently, CSS needs no second render: md() and lg()
 * for the width of the screen, Grid({ minColumnWidth }), or a container query in widgetCss(), as this box is a container.
 */
export const BoxWithConstraints = (p: BoxWithConstraintsProps, content: (constraints: BoxConstraints) => void): void => {
  const { initial, measureHeight = false, modifier, ...box } = p;
  const constraints = remember(() => mutableStateOf<BoxConstraints>({ maxWidth: initial?.maxWidth ?? 360, maxHeight: initial?.maxHeight ?? Infinity }));

  const measure = (el: HTMLElement) => {
    const s = getComputedStyle(el);
    const inside = (size: number, a: string, b: string) => size - (parseFloat(a) || 0) - (parseFloat(b) || 0);
    const maxWidth = inside(el.clientWidth, s.paddingLeft, s.paddingRight);
    const maxHeight = measureHeight ? inside(el.clientHeight, s.paddingTop, s.paddingBottom) : Infinity;
    const now = constraints.value;
    if (now.maxWidth !== maxWidth || now.maxHeight !== maxHeight) constraints.value = { maxWidth, maxHeight };
  };
  // A container does not grow with its content, so measuring cannot go round in circles.
  const container = Modifier.fillMaxWidth().css({ "container-type": measureHeight ? "size" : "inline-size" }).then(modifier).attach({
    name: "boxWithConstraints", key: measureHeight, value: null,
    setup: (el) => {
      // Right away as well, so the first paint in the browser has the real size.
      measure(el);
      const observer = new ResizeObserver(() => measure(el));
      observer.observe(el);
      return () => observer.disconnect();
    },
  });
  Box({ ...box, modifier: container }, () => content(constraints.value));
};
