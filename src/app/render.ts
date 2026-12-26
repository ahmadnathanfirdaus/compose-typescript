import { DomHost } from "../host/dom.ts";
import { ServerHost, ServerNode } from "../host/server.ts";
import { Composition, type Content } from "../runtime/composer.ts";
import { LAYER_ORDER, setRegistry } from "../style/css-registry.ts";
import { buildPageCss, createRegistry, installPageStyles, pageStyleOf, type PageStyle, type ThemeOrStyle } from "../style/page-css.ts";
import { fontsNeeded } from "./font-preload.ts";
import { trackLazy } from "./lazy-composable.ts";

export const mount = (container: Element, content: Content): Composition => {
  const host = new DomHost(container, container.childElementCount > 0);
  const composition = new Composition(host, container);
  composition.render(content);
  host.finishHydration();
  return composition;
};

/** Render a single composable into an element, without the router. The last argument is a theme, or all of `{ theme, themes, globalStyles }`. */
export const renderComposable = (container: Element, content: Content, style?: ThemeOrStyle): Composition => {
  const own = pageStyleOf(style);
  installPageStyles(own, () => buildPageCss(own));
  return mount(container, content);
};

const composeOnServer = (content: Content, style: PageStyle) => {
  const registry = createRegistry(style);
  const previous = setRegistry(registry);
  try {
    const root = new ServerNode("root");
    new Composition(new ServerHost(), root).renderOnce(content);
    return { root, registry };
  } finally {
    setRegistry(previous);
  }
};

/** Run a composable once and return its HTML and CSS. The last argument is a theme, or all of `{ theme, themes, globalStyles }`. */
export const renderToString = (content: Content, style?: ThemeOrStyle): { html: string; css: string } => {
  const own = pageStyleOf(style);
  const { root, registry } = composeOnServer(content, own);
  return { html: root.inner(), css: LAYER_ORDER + buildPageCss(own) + registry.toCss() };
};

/** Parts may contain other parts, each only known once the one around it is there. */
const MAX_LAZY_DEPTH = 20;

export interface ReadyPage {
  html: string;
  css: string;
  /** Ids of the lazyComposable() parts on it. */
  lazy: string[];
  /** Addresses of the font files its text needs. */
  fonts: string[];
}
/** Like renderToString(), but waits for the code of every lazyComposable() on the page. */
export const renderWhenReady = async (content: Content, style: PageStyle, pageCss: string): Promise<ReadyPage> => {
  for (let depth = 0; depth < MAX_LAZY_DEPTH; depth++) {
    const { result: { root, registry }, usage } = trackLazy(() => composeOnServer(content, style));
    if (!usage.missing.length) {
      return { html: root.inner(), css: pageCss + registry.toCss(), lazy: [...usage.ids], fonts: fontsNeeded(root, registry, style.globalStyles) };
    }
    await Promise.all(usage.missing);
  }
  throw new Error(`lazyComposable: more than ${MAX_LAZY_DEPTH} parts inside each other. Does one contain itself?`);
};
