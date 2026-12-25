import { DomHost } from "../host/dom.ts";
import { ServerHost, ServerNode } from "../host/server.ts";
import { Composition, type Content } from "../runtime/composer.ts";
import { buildBaseCss } from "../style/base-css.ts";
import { installBrowserStyles, LAYER_ORDER, setRegistry, StyleRegistry } from "../style/css-registry.ts";
import type { Theme } from "../style/theme.ts";
import { trackLazy } from "./lazy-composable.ts";

export const mount = (container: Element, content: Content): Composition => {
  const host = new DomHost(container, container.childElementCount > 0);
  const composition = new Composition(host, container);
  composition.render(content);
  host.finishHydration();
  return composition;
};

/** Render a single composable into an element, without the router. */
export const renderComposable = (container: Element, content: Content, theme?: Theme): Composition => {
  installBrowserStyles(buildBaseCss(theme));
  return mount(container, content);
};

/** Run a composable once and return its HTML and CSS. */
export const renderToString = (content: Content, theme?: Theme): { html: string; css: string } => {
  const registry = new StyleRegistry();
  const previous = setRegistry(registry);
  try {
    const container = new ServerNode("root");
    new Composition(new ServerHost(), container).renderOnce(content);
    return { html: container.inner(), css: LAYER_ORDER + buildBaseCss(theme) + registry.toCss() };
  } finally {
    setRegistry(previous);
  }
};

/** Parts may contain other parts, each only known once the one around it is there. */
const MAX_LAZY_DEPTH = 20;

/** Like renderToString(), but waits for the code of every lazyComposable() on the page. `lazy` has their ids. */
export const renderWhenReady = async (content: Content, theme?: Theme): Promise<{ html: string; css: string; lazy: string[] }> => {
  for (let depth = 0; depth < MAX_LAZY_DEPTH; depth++) {
    const { result, usage } = trackLazy(() => renderToString(content, theme));
    if (!usage.missing.length) return { ...result, lazy: [...usage.ids] };
    await Promise.all(usage.missing);
  }
  throw new Error(`lazyComposable: more than ${MAX_LAZY_DEPTH} parts inside each other. Does one contain itself?`);
};
