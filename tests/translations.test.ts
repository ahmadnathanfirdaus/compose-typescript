// @vitest-environment node
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createStringResources, lazyComposable, loadTranslations, renderToString, BasicText } from "../src/framework.ts";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";

const later = <T>(value: T) => new Promise<{ default: T }>((done) => setTimeout(() => done({ default: value }), 5));

describe("texts that are downloaded per language", () => {
  it("are fetched once, by whoever needs the language", async () => {
    const de = vi.fn(() => later({ home: "Start", back: "Zurück" }));
    const { getString } = createStringResources({ default: { home: "Home", back: "Back" }, translations: { de } });
    expect([getString("en", "back"), de.mock.calls.length]).toEqual(["Back", 0]);
    await loadTranslations("en");
    expect(de).not.toHaveBeenCalled();
    // Too early: better the other language than nothing.
    expect(getString("de", "back")).toBe("Back");
    await Promise.all([loadTranslations("de"), loadTranslations("de")]);
    expect([getString("de", "back"), de.mock.calls.length]).toEqual(["Zurück", 1]);
  });

  it("may be all of them, and say so when they are not there", async () => {
    const { getString } = createStringResources({ default: () => later({ home: "Home" }), translations: {} });
    expect(() => getString("xx", "home")).toThrow('await loadTranslations("xx")');
    await loadTranslations("xx");
    expect(getString("xx", "home")).toBe("Home");
  });

  it("can be asked for again after a failure", async () => {
    const de = vi.fn(() => later({ home: "Start" })).mockRejectedValueOnce(new Error("offline"));
    const { getString } = createStringResources({ default: { home: "Home" }, translations: { de } });
    await loadTranslations("de").catch(() => {});
    expect(getString("de", "home")).toBe("Home");
    await loadTranslations("de");
    expect(getString("de", "home")).toBe("Start");
  });

  it("arrive with a part of the page that is downloaded later", async () => {
    await loadTranslations("fr");
    const Part = lazyComposable(async () => {
      const { getString } = createStringResources({ default: { home: "Home" }, translations: { fr: () => later({ home: "Accueil" }) } });
      return () => BasicText(getString("fr", "home"));
    });
    await Part.preload();
    expect(renderToString(() => Part()).html).toContain("Accueil");
  });

  it("have to be complete", () => {
    // @ts-expect-error "back" is missing
    createStringResources({ default: { home: "Home", back: "Back" }, translations: { de: () => later({ home: "Start" }) } });
  });
});

describe("a build with three languages", () => {
  let site: BuiltSite;
  beforeAll(async () => { site = await buildFixture(fixture("languages"), {}, { base: "/base/" }); });
  afterAll(() => site.dispose());
  const preloaded = async (page: string) => {
    const files = [...(await site.read(page)).matchAll(/rel="modulepreload"[^>]*href="\/base\/([^"]+)"/g)].map((m) => m[1]);
    return (await Promise.all(files.map(site.read))).join("");
  };

  it("has every page in its language", async () => {
    expect(await site.read("de/greeting/index.html")).toMatch(/<title>Hallo title[\s\S]*Menü[\s\S]*Hallo Ana/);
    expect(await site.read("id/greeting/index.html")).toMatch(/<title>Halo title[\s\S]*Daftar menu[\s\S]*Halo Ana/);
    expect(await site.read("greeting/index.html")).toContain("Hello Ana");
  });

  it("has a page for unknown addresses in every language, and what its layout says", async () => {
    expect(await site.read("404.html")).toMatch(/<html lang="en"[\s\S]*Street in en/);
    expect(await site.read("de/404.html")).toMatch(/<html lang="de"[\s\S]*Street in de/);
    expect(JSON.parse(await site.read("de/404/data.json"))).toEqual({ status: 404, layout: { address: "Street in de" } });
  });

  it("sends people on with what comes after the question mark", async () => {
    const page = await site.read("de/former/index.html");
    expect(page).toContain('<script>location.replace("/base/de/greeting"+location.search+location.hash)</script>');
    expect(page).toContain('content="0;url=/base/de/greeting"');
  });

  it("downloads the texts of one language, together with the page", async () => {
    const german = await preloaded("de/greeting/index.html");
    expect(german).toContain("Gedrückt");
    expect(german).toContain("Nächste Seite");
    expect(german).not.toMatch(/Ditekan|Halaman berikutnya/);
    // The start page needs only what the layout says.
    expect(await preloaded("de/index.html")).not.toContain("Gedrückt");
    expect(await preloaded("greeting/index.html")).not.toMatch(/Gedrückt|Ditekan/);
  });

  it("keeps translations out of the files that everybody gets", async () => {
    const names = (await readdir(join(site.dir, "dist/assets"))).filter((name) => name.endsWith(".js"));
    const texts = await Promise.all(names.map((name) => site.read(`assets/${name}`)));
    const shared = texts.filter((text) => /createElement|Hello %s/.test(text));
    expect(shared.length).toBeGreaterThan(1);
    expect(shared.join("")).not.toMatch(/Gedrückt|Ditekan|Nächste/);
  });
});
