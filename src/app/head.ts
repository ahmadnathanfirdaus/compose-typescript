import { setMetaTitle } from "./page-title.ts";
import { joinLocale, type I18nConfig } from "../i18n/locale.ts";
import { escapeHtml } from "../host/server.ts";
import type { PageMeta } from "../router/page.ts";
import type { ActivePage } from "../router/router.ts";
import { withBase } from "../router/urls.ts";

export interface SiteConfig {
  name: string;
  /** Public address without a trailing slash. Needed for canonical URLs, the sitemap, and share images. */
  url?: string;
  /** Default share image. */
  image?: string;
}
export interface HeadTag {
  tag: "title" | "meta" | "link" | "script";
  attrs?: Record<string, string>;
  text?: string;
}
export interface HeadConfig {
  site?: SiteConfig;
  i18n: I18nConfig;
}

const OG_LOCALE: Record<string, string> = { id: "id_ID", en: "en_US" };

export const metaOf = (page: Pick<ActivePage, "route" | "params" | "locale" | "data">): PageMeta => {
  const meta = page.route?.module?.meta;
  return (typeof meta === "function" ? meta({ params: page.params, locale: page.locale, data: page.data }) : meta) ?? {};
};

export const absoluteUrl = (site: SiteConfig | undefined, path: string): string =>
  /^https?:/.test(path) ? path : `${site?.url ?? ""}${withBase(path)}`;

/** One list of tags, used for both HTML export and in-browser navigation. */
export const buildHead = (page: ActivePage, { site, i18n }: HeadConfig): HeadTag[] => {
  // Without data, a meta() that reads data cannot be called.
  const meta: PageMeta = page.error ? { title: site?.name, noindex: true } : metaOf(page);
  const tags: HeadTag[] = [];
  const named = (name: string, content?: string) => content && tags.push({ tag: "meta", attrs: { name, content } });
  const property = (name: string, content?: string) => content && tags.push({ tag: "meta", attrs: { property: name, content } });

  if (meta.title) tags.push({ tag: "title", text: meta.title });
  named("description", meta.description);
  if (meta.noindex || page.status === 404) named("robots", "noindex");
  property("og:title", meta.title);
  property("og:description", meta.description);
  property("og:type", meta.type ?? "website");
  property("og:site_name", site?.name);
  property("og:locale", OG_LOCALE[page.locale]);

  if (site?.url && page.status === 200) {
    const url = (locale: string) => absoluteUrl(site, joinLocale(page.path, locale, i18n));
    property("og:url", url(page.locale));
    tags.push({ tag: "link", attrs: { rel: "canonical", href: url(page.locale) } });
    if (i18n.locales.length > 1) {
      for (const l of i18n.locales) tags.push({ tag: "link", attrs: { rel: "alternate", hreflang: l, href: url(l) } });
      tags.push({ tag: "link", attrs: { rel: "alternate", hreflang: "x-default", href: url(i18n.locales[0]) } });
    }
    const image = meta.image ?? site.image;
    if (image) property("og:image", absoluteUrl(site, image));
    named("twitter:card", image ? "summary_large_image" : "summary");
  }
  for (const data of [meta.jsonLd ?? []].flat()) {
    tags.push({ tag: "script", attrs: { type: "application/ld+json" }, text: safeJson(data) });
  }
  return tags;
};

/** Safe to embed inside <script>: a "</script>" in the data cannot close the tag. */
export const safeJson = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");

const MARK = "data-k-head";

export const renderHead = (tags: HeadTag[]): string =>
  tags.map(({ tag, attrs = {}, text }) => {
    const list = Object.entries(attrs).map(([k, v]) => ` ${k}="${escapeHtml(v)}"`).join("");
    const open = `<${tag}${list}${tag === "title" ? "" : ` ${MARK}`}>`;
    if (tag === "meta" || tag === "link") return open;
    return `${open}${tag === "script" ? text : escapeHtml(text ?? "")}</${tag}>`;
  }).join("");

export const applyHead = (tags: HeadTag[], locale: string): void => {
  document.documentElement.lang = locale;
  for (const old of document.head.querySelectorAll(`[${MARK}]`)) old.remove();
  for (const { tag, attrs = {}, text } of tags) {
    if (tag === "title") {
      setMetaTitle(text ?? "");
      continue;
    }
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.setAttribute(MARK, "");
    if (text) el.textContent = text;
    document.head.append(el);
  }
};
