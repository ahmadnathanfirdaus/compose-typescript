import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Column, Element, Link, LocalRouter, createApp, createStringResources, notFound, rememberLocale, type Content, type PageProps,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { formatString } from "../src/i18n/string-resources.ts";

const strings = createStringResources({
  default: { hello: "Halo %s", home: "Beranda" },
  translations: { en: { hello: "Hello %s", home: "Home" } },
});
const load = async ({ params, locale }: { params: Record<string, string>; locale: string }) => {
  if (params.slug === "gone") notFound();
  return { title: `${params.slug}-${locale}</script>` };
};
const pages = {
  "./pages/index.ts": {
    default: () => { Text(strings.stringResource("hello", "Budi")); Link({ href: "/post/a" }, () => Text("a")); },
    meta: ({ locale }: PageProps) => ({ title: strings.getString(locale, "home"), description: "d" }),
  },
  "./pages/post/[slug].ts": {
    default: ({ data }: PageProps<typeof load>) => Text(data.title, { as: "h1" }),
    load,
    staticPaths: () => [{ slug: "a" }],
    meta: ({ data }: PageProps<typeof load>) => ({ title: data.title, type: "article", jsonLd: { "@type": "Article", name: data.title } }),
  },
  "./pages/secret.ts": { default: () => Text("x"), meta: { noindex: true } },
  "./pages/404.ts": { default: () => Text("not here", { as: "h1" }) },
};
const layout = (page: Content, data: { footer: string }) => {
  Column({ as: "main" }, page);
  Text(`${data.footer} ${rememberLocale()}`, { as: "footer" });
};
const options = {
  pages, layout,
  loadLayout: ({ locale }: { locale: string }) => ({ footer: `kaki-${locale}` }),
  i18n: { locales: ["id", "en"] },
  site: { name: "Site", url: "https://example.test", image: "/og.png" },
};
const settle = () => new Promise((r) => setTimeout(r, 0));

describe("strings.json", () => {
  it("fills in arguments as on Android", () => {
    expect(formatString("%2$s then %1$s, 100%%", ["a", "b"])).toBe("b then a, 100%");
    expect(strings.getString("en", "hello", "Ani")).toBe("Hello Ani");
    expect(strings.getString("fr", "home")).toBe("Beranda");
  });
});

describe("exporting pages", () => {
  const server = () => {
    const doc = globalThis.document;
    // @ts-expect-error createApp treats a missing document as the server
    delete globalThis.document;
    try { return createApp(options); } finally { globalThis.document = doc; }
  };

  it("lists all pages in all languages", async () => {
    expect((await server().listPages()).urls.sort()).toEqual(["/", "/en", "/en/post/a", "/en/secret", "/post/a", "/secret"]);
  });

  it("embeds data, meta, canonical, and hreflang safely", async () => {
    const app = server();
    const page = await app.renderPage("/en/post/a", await app.loadPayload("/en/post/a"));
    expect(page.lang).toBe("en");
    expect(page.html).toContain("a-en&lt;/script&gt;</h1>");
    expect(page.html).toContain("kaki-en en");
    expect(page.head).toContain('<link rel="canonical" href="https://example.test/en/post/a" data-k-head>');
    expect(page.head).toContain('hreflang="x-default" href="https://example.test/post/a"');
    expect(page.head).toContain('property="og:image" content="https://example.test/og.png"');
    expect(page.head).toContain('"name":"a-en\\u003c/script>"');
    expect(page.head).not.toContain("a-en</script>");
  });

  it("notFound() becomes a 404 page that is not indexed", async () => {
    const app = server();
    const payload = await app.loadPayload("/post/gone");
    expect(payload.status).toBe(404);
    const page = await app.renderPage("/post/gone", payload);
    expect(page.html).toContain("not here");
    expect(page.head).toContain('name="robots" content="noindex"');
  });

  it("the sitemap holds all languages except noindex pages", async () => {
    const app = server();
    const files = app.siteFiles((await app.listPages()).urls);
    expect(files["sitemap.xml"]).toContain("<loc>https://example.test/en/post/a</loc>");
    expect(files["sitemap.xml"]).not.toContain("secret");
    expect(files["robots.txt"]).toContain("Sitemap: https://example.test/sitemap.xml");
  });
});

describe("navigation in the browser", () => {
  const html = (sel: string) => document.querySelector(sel)?.textContent;
  let requests: string[];
  beforeEach(() => {
    requests = [];
    vi.stubGlobal("scrollTo", () => {});
    vi.stubGlobal("fetch", async (url: string) => {
      const path = new URL(url, "http://localhost").searchParams.get("path")!;
      requests.push(path);
      if (path.includes("broken")) throw new TypeError("cut off");
      const locale = path.startsWith("/en") ? "en" : "id";
      const body = { status: 200, data: { title: `data ${path}` }, layout: { footer: `kaki-${locale}` } };
      return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
    });
    document.body.innerHTML = '<div id="app"></div>';
    document.head.innerHTML = "";
    history.replaceState(null, "", "/");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("fetches data, changes the title, and moves the focus", async () => {
    createApp(options);
    await settle();
    expect(document.title).toBe("Beranda");
    document.querySelector("a")!.click();
    await settle();
    expect(location.pathname).toBe("/post/a");
    expect(html("h1")).toBe("data /post/a");
    expect(document.title).toBe("data /post/a");
    expect(document.activeElement!.localName).toBe("main");
  });

  it("shows an error screen with a button to try again", async () => {
    createApp({ ...options, pages: { ...pages, "./pages/index.ts": { default: () => Link({ href: "/post/broken" }, () => Text("x")) } } });
    await settle();
    document.querySelector("a")!.click();
    await settle();
    expect(html("h1")).toBe("This page could not be loaded.");
    expect(document.querySelector("button")!.textContent).toBe("Try again");
  });

  it("keeps the choice of light or dark in the dev server too, whose pages come without the script", () => {
    localStorage.setItem("compose-typescript-color-mode", "dark");
    createApp(options);
    expect(document.documentElement.dataset.theme).toBe("dark");
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("uses embedded data without asking again", async () => {
    document.body.innerHTML += '<script id="compose-typescript-data" type="application/json">{"url":"/","status":200,"layout":{"footer":"embedded"}}</script>';
    createApp(options);
    expect(html("footer")).toBe("embedded id");
    expect(requests).toEqual([]);
  });

  it("shows the 404 page when the host answers an unknown address with another page", async () => {
    vi.stubGlobal("fetch", async () => new Response("<html>", { headers: { "content-type": "text/html" } }));
    history.replaceState(null, "", "/not-here");
    document.body.innerHTML = '<div id="app"><p>home</p></div>' +
      '<script id="compose-typescript-data" type="application/json">{"url":"/","status":200,"layout":{"footer":"embedded"}}</script>';
    createApp(options);
    await settle();
    expect(html("h1")).toBe("not here");
    expect(html("footer")).toBe("embedded id");
    expect(document.querySelector("p")).toBeNull();
  });

  it("asks for the layout in its language when the host has one page for all unknown addresses", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => { asked.push(decodeURIComponent(url)); return Response.json({ status: 404, layout: { footer: "asked for" } }); });
    const unknown = async (address: string) => {
      history.replaceState(null, "", address);
      document.body.innerHTML = '<div id="app"><p>home</p></div>' +
        '<script id="compose-typescript-data" type="application/json">{"url":"/404","status":404,"layout":{"footer":"embedded"}}</script>';
      createApp(options);
      await settle();
      return [html("h1"), html("footer")];
    };
    expect([await unknown("/not-here"), asked]).toEqual([["not here", "embedded id"], []]);
    expect(await unknown("/en/not-here")).toEqual(["not here", "asked for en"]);
    expect(asked).toEqual([expect.stringContaining("/en/404")]);
  });
});

describe("links", () => {
  it("refuses javascript: and leaves external links alone", async () => {
    const page = (href: string) => ({ "./pages/index.ts": { default: () => Element("div", {}, () => Link({ href }, () => Text("x"))) } });
    const doc = globalThis.document;
    // @ts-expect-error see above
    delete globalThis.document;
    try {
      const render = async (href: string) => (await createApp({ pages: page(href) }).renderPage("/", { status: 200 })).html;
      // Browsers skip control characters in front of an address, and tabs and line breaks anywhere in it.
      for (const href of ["javascript:alert(1)", " JavaScript:alert(1)", "\u0001javascript:alert(1)", "java\nscript:alert(1)", "javascript\t:alert(1)"]) {
        await expect(render(href), JSON.stringify(href)).rejects.toThrow("javascript:");
      }
      expect(await render("//outer.test/x")).toContain('href="//outer.test/x"');
      expect(await render("mailto:a@b.test")).toContain('href="mailto:a@b.test"');
    } finally {
      globalThis.document = doc;
    }
  });

  it("navigate() refuses javascript: too", async () => {
    history.replaceState(null, "", "/");
    document.body.innerHTML = '<div id="app"></div>';
    let router: typeof LocalRouter.current | undefined;
    createApp({ pages: { "./pages/index.ts": { default: () => { router = LocalRouter.current; } } } });
    await settle();
    for (const href of ["javascript:alert(1)", "java\nscript:alert(1)"]) expect(() => router!.navigate(href), JSON.stringify(href)).toThrow("javascript:");
  });
});
