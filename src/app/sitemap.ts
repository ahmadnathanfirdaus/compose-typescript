import { escapeHtml } from "../host/server.ts";
import { absoluteUrl, type SiteConfig } from "./head.ts";

export interface SitemapEntry {
  url: string;
  alternates: { locale: string; url: string }[];
}

export const renderSitemap = (site: SiteConfig, entries: SitemapEntry[]): string => {
  const loc = (path: string) => escapeHtml(absoluteUrl(site, path));
  const urls = entries.map((e) => {
    const links = e.alternates.length > 1
      ? e.alternates.map((a) => `<xhtml:link rel="alternate" hreflang="${a.locale}" href="${loc(a.url)}"/>`).join("")
      : "";
    return `<url><loc>${loc(e.url)}</loc>${links}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ` +
    `xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
};

export const renderRobots = (site: SiteConfig): string =>
  `User-agent: *\nAllow: /\nSitemap: ${absoluteUrl(site, "/sitemap.xml")}\n`;
