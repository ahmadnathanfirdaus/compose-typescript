// @vitest-environment node
import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { toRequest } from "../plugin/server/node-http.mjs";
import { Element, Link, LocalRouter, Modifier, createApp, redirect, renderToString } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";

describe("the address of a request", () => {
  const addressOf = (url: string, { host = "site.test", origin }: { host?: string; origin?: string } = {}) =>
    toRequest({ url, method: "GET", headers: { host } } as unknown as IncomingMessage, { origin }).request.url;

  it("belongs to this site, whatever the first line of the request says", () => {
    expect(addressOf("/a?b=c")).toBe("http://site.test/a?b=c");
    for (const url of ["//evil.test/a?b=c", "http://evil.test/a?b=c", "/\\evil.test/a?b=c", "https://user@evil.test:99/a?b=c"]) {
      expect(new URL(addressOf(url, { origin: "https://shop.test" })).origin, url).toBe("https://shop.test");
      expect(new URL(addressOf(url)).origin, url).toBe("http://site.test");
    }
    expect(addressOf("http://evil.test/a?b=c", { origin: "https://shop.test" })).toBe("https://shop.test/a?b=c");
    expect(addressOf("*")).toBe("http://site.test/");
  });
});

describe("addresses inside the site", () => {
  it("redirect() refuses what only looks like a path", () => {
    for (const href of ["//evil.test", "/\\evil.test", "/\t/evil.test", "/\n/evil.test", "/\r\\evil.test", "https:/\t/evil.test", "javascript:alert(1)", "\u0001javascript:alert(1)"]) {
      expect(() => redirect(href), JSON.stringify(href)).toThrow("redirect() needs");
    }
    for (const href of ["/", "/sign-in?next=/a b", "https://other.test/x"]) expect(() => redirect(href)).toThrow(`Redirect to ${href}`);
  });

  it("the path of a page never starts with two slashes, so a link to it stays here", async () => {
    const Page = () => Element("nav", {}, () => Link({ href: LocalRouter.current.match.path, locale: "id" }, () => Text("Bahasa Indonesia")));
    const app = createApp({ pages: { "./pages/[name].ts": { default: Page } }, i18n: { locales: ["id", "en"] } });
    for (const url of ["//evil.test", "/en//evil.test", "/en///evil.test/"]) {
      expect((await app.renderPage(url, { status: 200 })).html, url).toContain('href="/evil.test"');
    }
  });
});

describe("style values", () => {
  const css = (color: string) => renderToString(() => Element("div", { modifier: Modifier.css({ color }) }));
  const inline = (color: string) => renderToString(() => Element("div", { modifier: Modifier.style({ color }) })).html;

  it("hold one declaration, also when they come from somebody else", () => {
    for (const value of ["red;position:fixed", "red;background:url(https://evil.test/x)", "red/*", 'red"', "url(a", "red;"]) {
      expect(() => css(value), value).toThrow(/Invalid CSS value/);
      expect(inline(value), value).toBe("<div></div>");
    }
    for (const value of ["red", "var(--a, rgb(1 2 3))", 'url("data:image/png;base64,AA==")', "url(data:image/png;base64,AA==)", "'a;b'"]) {
      expect(css(value).css, value).toContain(`color:${value}`);
      expect(inline(value), value).toContain("style=");
    }
  });
});
