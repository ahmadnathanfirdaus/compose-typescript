// @vitest-environment node
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { toRegExpSource } from "../plugin/pwa/addresses.js";
// @ts-expect-error plain JS module
import { createManifest } from "../plugin/pwa/manifest.js";
// @ts-expect-error plain JS module
import { readQueue, readRules } from "../plugin/pwa/worker-config.js";

const png = (width: number, height: number) => {
  const file = Buffer.alloc(24);
  Buffer.from("89504e470d0a1a0a", "hex").copy(file);
  file.writeUInt32BE(width, 16);
  file.writeUInt32BE(height, 20);
  return file;
};
const files: Record<string, Buffer> = { "/a.png": png(192, 192), "/b.png": png(512, 512), "/fake.png": Buffer.from("<html>"), "/logo.svg": Buffer.from("<svg/>") };
const colors = { light: { surface: "#fff", background: "#eee" }, dark: { surface: "#000", background: "#111" } };
const create = (options: object, base = "/") => createManifest(options, { base, colors, readPublicFile: (path: string) => files[path] ?? null });

describe("the manifest", () => {
  it("fills in what it can find out, and puts the site folder in front of paths", () => {
    const { manifest, errors, warnings } = create({
      name: "My Shop", icons: ["/a.png", { src: "/b.png", purpose: "maskable" }],
      shortcuts: [{ name: "Sell", url: "/sell" }], shareTarget: { page: "/share", text: "words", url: "link" },
    }, "/shop/");
    expect([errors, warnings]).toEqual([[], []]);
    expect(manifest).toEqual({
      id: "/shop/", name: "My Shop", start_url: "/shop/", scope: "/shop/", display: "standalone", theme_color: "#fff", background_color: "#eee",
      icons: [{ src: "/shop/a.png", sizes: "192x192", type: "image/png", purpose: "any" }, { src: "/shop/b.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
      shortcuts: [{ name: "Sell", url: "/shop/sell" }],
      share_target: { action: "/shop/share", method: "GET", params: { text: "words", url: "link" } },
    });
  });

  it("finds mistakes that browsers pass over in silence", () => {
    const messages = (options: object) => create({ name: "x", icons: ["/a.png", "/b.png"], ...options }).errors.join("\n");
    expect(messages({ name: "" })).toContain("name is missing");
    expect(messages({ icons: ["/none.png"] })).toContain("/none.png is not in the public folder");
    expect(messages({ icons: [{ src: "/a.png", sizes: "512x512" }] })).toContain("is 192x192, not 512x512");
    expect(messages({ icons: ["/fake.png"] })).toContain("not a PNG file inside");
    expect(messages({ icons: ["/a.bmp"] })).toContain("is not an SVG, PNG");
    expect(messages({ startUrl: "https://other.test/" })).toContain("startUrl has to be a path");
    expect(messages({ shortcuts: [{ url: "/a" }] })).toContain("needs a name");
    expect(messages({ shareTarget: { page: "/share" } })).toContain("shareTarget needs");
    expect(messages({ display: "window" })).toContain("display has to be one of");
  });

  it("warns about what keeps the app from being installed", () => {
    const { errors, warnings } = create({ name: "A name that is much too long", icons: ["/a.png"], themeColor: "var(--x)" });
    expect(errors).toEqual([]);
    expect(warnings.join("\n")).toMatch(/shortName[\s\S]*512x512[\s\S]*maskable[\s\S]*depends on CSS/);
    expect(create({ name: "x", icons: ["/logo.svg"] }).warnings.join()).toContain("iPhones need a PNG");
  });
});

describe("addresses of rules", () => {
  const matches = (pattern: string, address: string, base?: string) => new RegExp(toRegExpSource(pattern, base)).test(address);
  it("tells one part from everything below", () => {
    expect(["/api", "/api/a", "/api/a/b", "/apis"].map((a) => matches("/api/**", a))).toEqual([true, true, true, false]);
    expect(["/media/a.jpg", "/media/a/b.jpg", "/media/"].map((a) => matches("/media/*", a))).toEqual([true, false, true]);
    expect(matches("/fonts/*.woff2", "/fonts/a.woff2")).toBe(true);
    expect(matches("/a.b", "/aXb")).toBe(false);
    expect(matches("/api/**", "/sub/api/x", "/sub/")).toBe(true);
    expect(matches("https://cdn.test/**", "https://cdn.test/a/b.css")).toBe(true);
    expect(() => toRegExpSource("api/*")).toThrow('has to start with "/"');
  });

  it("refuses rules that cannot work", () => {
    expect(readRules({ "/a": "cache-first" })).toMatchObject([{ strategy: "cache-first", name: "/a", maxEntries: 50, personal: false }]);
    expect(() => readRules({ "/a": "cache" })).toThrow("needs a strategy");
    expect(() => readRules({ "/a": { strategy: "cache-first", maxEntries: 0 } })).toThrow("above 0");
    expect(() => readQueue({ paths: [] })).toThrow("queue needs paths");
    expect(() => readQueue({ paths: ["/a"], methods: ["GET"] })).toThrow("for changes");
  });
});
