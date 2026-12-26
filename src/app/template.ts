import { escapeHtml } from "../host/server.ts";
import { withBase } from "../router/urls.ts";
import type { Route } from "../router/routes.ts";
import type { I18nConfig } from "../i18n/locale.ts";
import { safeJson } from "./head.ts";

/** What the plugin knows after the browser bundle was written. Addresses include the base. */
export interface BuiltFiles {
  /** The index.html that Vite wrote. */
  template: string;
  /** Files of pages from a lazy glob, by route pattern. */
  pages: Record<string, string[]>;
  /** Texts that are downloaded on their own, by route pattern and language. "" is for languages without a translation. */
  texts: Record<string, Record<string, string[]>>;
  /** Files of lazyComposable() parts, by id. */
  lazy: Record<string, string[]>;
}
export interface RenderedPage {
  html: string;
  head: string;
  lang: string;
}

const ROOT = '<div id="app"></div>';

export const fillTemplate = (template: string, { html, head, lang }: RenderedPage): string => {
  if (!template.includes(ROOT)) throw new Error(`index.html needs ${ROOT}, written exactly like this.`);
  return (head.includes("<title>") ? template.replace(/<title>[\s\S]*?<\/title>/, "") : template)
    .replace(/<html([^>]*?)\slang="[^"]*"/, "<html$1")
    .replace("<html", () => `<html lang="${escapeHtml(lang)}"`)
    .replace("</head>", () => `${head}</head>`)
    .replace(ROOT, () => `<div id="app">${html}</div>`);
};

/** Lets the browser fetch the code of a page together with the start file, instead of after it. */
export const preloadTags = (files: string[], template = ""): string =>
  [...new Set(files)].filter((file) => !template.includes(`"${file}"`)).map((file) =>
    file.endsWith(".css")
      ? `<link rel="stylesheet" crossorigin href="${escapeHtml(file)}">`
      : `<link rel="modulepreload" crossorigin href="${escapeHtml(file)}">`,
  ).join("");

const FONT_TYPES: Record<string, string> = { woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf" };
/** Otherwise a browser only finds out about a font when it has the styles and the text. Fonts always come without cookies. */
export const preloadFonts = (files: string[]): string =>
  files.map((file) => {
    const type = FONT_TYPES[/\.(\w+)(?:[?#]|$)/.exec(file)?.[1] ?? ""];
    return `<link rel="preload" as="font"${type ? ` type="${type}"` : ""} crossorigin href="${escapeHtml(file)}">`;
  }).join("");

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** As a regular expression, also used by the service worker. */
export const patternSource = (route: Pick<Route, "segments">, i18n: I18nConfig): string => {
  const prefixes = i18n.locales.slice(1).map(escapeRegExp).join("|");
  const path = route.segments.map((s) => `/${s.startsWith("[") ? "[^/]+" : escapeRegExp(encodeURI(s))}`).join("");
  return `^${escapeRegExp(withBase(""))}${prefixes && `(?:/(?:${prefixes}))?`}${path}/?$`;
};

/** One shell serves every address, so a line of script picks the files of the page that was asked for. */
export const preloadScript = (routes: Route[], i18n: I18nConfig, files: Pick<BuiltFiles, "pages">): string => {
  const code = (route: Route) => (files.pages[route.pattern] ?? []).filter((file) => file.endsWith(".js"));
  const listed = routes.filter((route) => route.pattern !== "/404");
  if (!listed.some((route) => code(route).length)) return "";
  const names = [...new Set(listed.flatMap(code))];
  const table = listed.map((route) => [patternSource(route, i18n), code(route).map((file) => names.indexOf(file))]);
  return `<script>(function(n,t){for(var i=0;i<t.length;i++)if(new RegExp(t[i][0]).test(location.pathname)){t[i][1].forEach(function(f){` +
    `var l=document.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href=n[f];document.head.appendChild(l)});break}` +
    `})(${safeJson(names)},${safeJson(table)})</script>`;
};
