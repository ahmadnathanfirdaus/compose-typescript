import { clearDeps, withObserver, type Observer } from "../runtime/state.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";

type Styles = Record<string, string>;

/**
 * CSS that follows state on its own: when a value read inside `styles` changes, only the element is written and no
 * composable reruns. For values that change every frame and are not covered by Modifier.graphicsLayer(), e.g. colors.
 *
 *   const tint = animateColorAsState(on ? Colors.primary : Colors.surface);
 *   Box({ modifier: Modifier.padding(8).then(animatedStyle(() => ({ "background-color": tint.value }))) });
 */
export const animatedStyle = (styles: () => Styles): ModifierChain => {
  const initial = withObserver(null, styles);
  return Modifier.style(initial).attach({
    // Two of these can be combined as long as they set different properties.
    name: `animated-style:${Object.keys(initial).join()}`,
    key: styles,
    value: styles,
    setup: (element) => {
      // Empty, so the first write also corrects what a previous observer left behind.
      let written: Styles = {};
      let scheduled = false;
      let stopped = false;
      const observer: Observer = {
        deps: new Set(),
        notify: () => {
          if (scheduled) return;
          scheduled = true;
          queueMicrotask(write);
        },
      };
      const write = () => {
        scheduled = false;
        if (stopped) return;
        clearDeps(observer);
        const next = withObserver(observer, styles);
        for (const name in written) if (!(name in next)) element.style.removeProperty(name);
        for (const name in next) if (next[name] !== written[name]) element.style.setProperty(name, next[name]);
        written = next;
      };
      write();
      return () => {
        stopped = true;
        clearDeps(observer);
      };
    },
  });
};
