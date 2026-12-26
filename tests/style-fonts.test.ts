// @vitest-environment node
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFontFile } from "../plugin/font-file.js";
import { defineTheme, renderToString } from "../src/framework.ts";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";
import { makeTtf, makeWoff, makeWoff2 } from "./font-maker.ts";

describe("reading a font file", () => {
  const sizes = { unitsPerEm: 1000, ascent: 900, descent: 250, lineGap: 50, letterWidth: 500 };
  it.each([
    ["ttf", makeTtf({ width: 500 })], ["woff", makeWoff({ width: 500 })], ["woff2", makeWoff2({ width: 500 })], ["woff2 with every table as it was", makeWoff2({ width: 500 }, false)],
  ])("%s", (_name, file) => expect(readFontFile(file)).toEqual({ weight: "400", style: "normal", metrics: sizes }));

  it("knows a variable font, and how wide it is in bold", () => {
    expect(readFontFile(makeWoff2({ width: 500, widerAtMost: 100 }))).toEqual({ weight: "100 900", style: "normal", metrics: { ...sizes, boldLetterWidth: 560 } });
  });
  it("knows italic ones, and says nothing about the width without Latin letters", () => {
    const { style, weight, metrics } = readFontFile(makeTtf({ width: 500, isItalic: true, weight: 700, letters: [0x370, 0x3ff] }));
    expect([style, weight, metrics.letterWidth]).toEqual(["italic", "700", undefined]);
  });
  it("explains what it cannot read", () => expect(() => readFontFile(Buffer.from("not a font at all"))).toThrow(/not a woff2/));
});

describe("fonts of a theme", () => {
  const metrics = { unitsPerEm: 1000, ascent: 900, descent: 250, lineGap: 0, letterWidth: 449 };
  const facesOf = (css: string) => css.match(/@font-face\{[^}]*\}/g) ?? [];

  it("write a rule per file, and a stand-in that takes the same room", () => {
    const { theme } = defineTheme({ fonts: { text: { family: "My Font", files: [{ src: "/a.woff2", weight: "100 900", unicodeRange: "U+0-FF", metrics }] } } });
    const { css } = renderToString(() => {}, theme);
    expect(facesOf(css)).toEqual([
      '@font-face{font-family:"My Font";src:url("/a.woff2") format("woff2");font-weight:100 900;font-style:normal;font-display:swap;unicode-range:U+0-FF}',
      '@font-face{font-family:"My Font fallback";src:local("Arial"),local("Roboto"),local("Liberation Sans");size-adjust:100%;ascent-override:90%;descent-override:25%;line-gap-override:0%}',
      expect.stringContaining('font-weight:600 900;src:local("Arial Bold")'),
    ]);
    expect(css).toContain('--app-fonts-text:"My Font","My Font fallback",sans-serif');
  });
  it("have no stand-in without sizes, take them by hand, and choose it by the last name", () => {
    const plain = defineTheme({ fonts: { text: { family: "A", files: ["/a.woff2"] } } }).theme;
    expect(renderToString(() => {}, plain).css).toContain('--app-fonts-text:"A",sans-serif');
    const serif = defineTheme({ fonts: { text: { family: "A", files: ["/a.woff2"], metrics, fallback: "Georgia, serif" } } }).theme;
    expect(renderToString(() => {}, serif).css).toContain('src:local("Times New Roman")');
  });
  it("cannot leave the style sheet through a name or an address", () => {
    const { theme } = defineTheme({ fonts: { text: { family: 'A"</style>', files: ['/a")}</style>.woff2'] } } });
    const { css } = renderToString(() => {}, theme);
    expect(css).not.toContain("</style");
    expect(css).toContain(String.raw`url("/a\")}\3c /style>.woff2")`);
  });
});

describe("a build with fonts", () => {
  let site: BuiltSite;
  const FILES = {
    regular: { width: 500 }, bold: { width: 540, weight: 700 }, italic: { width: 500, isItalic: true }, greek: { width: 600, letters: [0x370, 0x3ff] as [number, number] },
    title: { width: 800, widerAtMost: 100 },
  };
  beforeAll(async () => {
    const folder = join(fixture("fonts"), "src/files");
    await mkdir(folder, { recursive: true });
    for (const [name, font] of Object.entries(FILES)) await writeFile(join(folder, `${name}.woff2`), makeWoff2(font));
    site = await buildFixture(fixture("fonts"));
  }, 60_000);
  afterAll(() => site?.dispose());

  const preloaded = async (page: string) =>
    [...(await site.read(page)).matchAll(/<link rel="preload" as="font" type="font\/woff2" crossorigin href="\/assets\/(\w+)-[^"]+\.woff2">/g)].map((m) => m[1]).sort();

  it("asks early for the files that the text of a page needs, and for no other", async () => {
    expect(await preloaded("index.html")).toEqual(["regular"]);
    expect(await preloaded("title/index.html")).toEqual(["bold", "title"]);
    expect(await preloaded("greek/index.html")).toEqual(["greek", "italic"]);
    expect(await preloaded("global/index.html")).toEqual(["title"]);
  });
  it("keeps small fonts as files and leaves the code for the styles out of the browser bundle", async () => {
    const names = await readdir(join(site.dir, "dist/assets"));
    expect(names.filter((n) => n.endsWith(".woff2"))).toHaveLength(5);
    const code = (await Promise.all(names.filter((n) => n.endsWith(".js")).map((n) => site.read(`assets/${n}`)))).join("");
    expect(code).not.toContain("box-sizing:border-box");
    expect(code).not.toContain("prefers-contrast:more){:root{--k-");
  });
});
