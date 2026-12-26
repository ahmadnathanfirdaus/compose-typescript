import { Column, Element, Grid, Modifier, Row, key, type Content, type PageProps } from "compose-typescript";
import { Button, Card, Colors, ComposeUiTheme, Elevation, Motion, Shapes, Spacing, Table, Text, Typography, sunken } from "compose-typescript/ui";
import { PageColumn } from "../../../shared/article/article-page.ts";
import { hiddenText } from "../../../shared/article/code-block.ts";
import { Heading } from "../../../shared/article/heading.ts";
import { InlineText, textLink } from "../../../shared/article/inline.ts";
import { SiteLink } from "../../../shared/article/site-link.ts";
import { Outline } from "../../../shared/article/outline.ts";
import { parseInline } from "../../../shared/content/markdown.ts";
import type { Inline } from "../../../shared/content/blocks.ts";
import { MONO, Type, Width } from "../../../shared/theme.ts";
import { OWN_PAGES } from "../own-pages.ts";
import { titled } from "../site.ts";
import { COLOR_GROUPS } from "../tokens/color-words.ts";
import { SURFACES, readContrasts, readTheme, type ColorValue } from "../tokens/read-theme.ts";

const PAGE = OWN_PAGES["/tokens"];

export const load = () => ({
  theme: readTheme(),
  contrasts: readContrasts(),
  groups: COLOR_GROUPS.map(({ title, text, colors }) => ({ title, text: parseInline(text), colors: Object.entries(colors).map(([name, word]) => ({ name, word: parseInline(word) })) })),
});
export const meta = { title: titled(PAGE.title), description: PAGE.description };

const SECTIONS = ["Colors", "Contrast", "Text", "Corners", "Spacing", "Heights and density", "Depth", "Motion"];
const idOf = (title: string): string => title.toLowerCase().replaceAll(" ", "-");
const outline = SECTIONS.map((text) => ({ id: idOf(text), text, level: 2 as const, isCode: false }));

const TokensPage = ({ data: { theme, contrasts, groups } }: PageProps<typeof load>) => {
  PageColumn({
    title: PAGE.title, description: "The values of the theme by their names. This page reads them from the theme, so it cannot say something else than the components do.",
    aside: () => Element("aside", { modifier: Modifier.width(Width.outline).css({ "flex-shrink": "0", display: "none", "align-self": "stretch" }).padding({ right: 16 }).xl((m) => m.css({ display: "block" })) }, () => Outline(outline)),
  }, () => {
    Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: Width.figure }).css({ gap: "56px" }), horizontalAlignment: "stretch" }, () => {
      Section("Colors", ["Use the names, such as ", { kind: "code", text: "Colors.surface" }, ". Each one has a value for light and one for dark pages."], () => {
        for (const group of groups) key(group.title, () => ColorGroup(group, theme.colors));
      });
      Section("Contrast", ["The contrast of text on every surface, light and dark. Text needs 4.5. A test checks this, also for dozens of other accents."], () => {
        Table({
          caption: "Contrast of text on surfaces", parts: { caption: hiddenText, cell: Modifier.css({ "white-space": "nowrap", "font-variant-numeric": "tabular-nums" }) }, rows: Object.entries(contrasts), rowKey: ([name]) => name,
          columns: [
            { header: "Text", cell: ([name]) => Text(name, { fontFamily: MONO, fontSize: "0.8125rem", fontWeight: 600 }) },
            ...SURFACES.map((surface, i) => ({ header: surface, cell: ([, ratios]: [string, [number, number][]]) => `${ratios[i][0].toFixed(1)} / ${ratios[i][1].toFixed(1)}` })),
          ],
        });
      });
      Section("Text", ["For ", { kind: "code", text: "style" }, " of ", { kind: "code", text: "Text" }, ". Sizes are in rem, so they follow the text size that somebody chose."], () => {
        Element("ul", {}, () => {
          for (const [name, parts] of Object.entries(theme.text)) key(name, () => Element("li", { modifier: line.padding({ vertical: 14 }).css({ display: "grid", gap: "4px" }) }, () => {
            Text(name, { style: Typography[name as keyof typeof Typography], modifier: Modifier.css({ "overflow-wrap": "anywhere" }) });
            Text([`Typography.${name}`, parts.size, parts.weight && `weight ${parts.weight}`, `line ${parts.line}`].filter(Boolean).join("  ·  "), { fontFamily: MONO, fontSize: "0.8125rem", color: Colors.muted });
          }));
        });
      });
      Section("Corners", ["Small parts have small corners, and what is inside of something has a smaller one than what is around it."], () => {
        Samples(Object.entries({ ...theme.corners, full: Shapes.full }), "Shapes", (name) => {
          Element("div", { modifier: Modifier.height(64).background(Colors.surface).border(1, Colors.controlOutline).borderRadius(Shapes[name as keyof typeof Shapes]) });
        });
      });
      Section("Spacing", ["For ", { kind: "code", text: "padding()" }, " and gaps."], () => {
        Samples(Object.entries(theme.space), "Spacing", (name) => {
          Element("div", { modifier: Modifier.height(24).width(Spacing[name as keyof typeof Spacing]).background(Colors.primary).borderRadius(2) });
        });
      });
      Section("Heights and density", [
        "How high a key is, and how far it stands out. With ", { kind: "code", text: 'density: "compact"' }, " they get smaller. On touch screens a key still reacts within 44 px.",
      ], () => {
        Row({ wrap: true, modifier: Modifier.css({ gap: "20px", "align-items": "center" }) }, () => {
          Densities();
        });
        Table({
          caption: "Heights", parts: { caption: hiddenText }, rows: Object.entries(theme.sizes).filter(([name]) => !["row", "touch"].includes(name)), rowKey: ([name]) => name,
          columns: [
            { header: "Name", cell: ([name]) => Text(`Sizes.${name}`, { fontFamily: MONO, fontSize: "0.8125rem", fontWeight: 600 }) },
            { header: "Normal", cell: ([, [normal]]) => normal }, { header: "Compact", cell: ([, [, compact]]) => compact },
          ],
        });
      });
      Section("Depth", ["Height is said by a side or by a sunken shadow. These soft shadows are only for what lies above the page. ", { kind: "link", text: "Relief", href: "/guide/relief" }, " says when to use which."], () => {
        Samples(Object.entries(theme.shadows), "Elevation", (name) => {
          const isWell = name === "well";
          Element("div", { modifier: (isWell ? sunken() : Modifier.background(Colors.surfaceRaised).borderRadius(Shapes.medium).shadow(Elevation[name as keyof typeof Elevation])).height(72).margin({ bottom: 14 }) });
        });
      });
      Section("Motion", ["Short and mechanical. Press a sample. For people who asked for less motion, the durations are 0 and nothing moves."], () => {
        Element("ul", {}, () => {
          for (const [name, value] of Object.entries(theme.motion).filter(([name]) => name !== "travel")) key(name, () => Element("li", { modifier: line.padding({ vertical: 10 }).css({ display: "flex", gap: "16px", "align-items": "center", "justify-content": "space-between" }) }, () => {
            Element("div", {}, () => {
              Text(`Motion.${name}`, { fontFamily: MONO, fontSize: "0.8125rem", fontWeight: 600, modifier: Modifier.css({ display: "block" }) });
              Text(value, { fontFamily: MONO, fontSize: "0.8125rem", color: Colors.muted });
            });
            Mover(name as keyof typeof Motion);
          }));
        });
        Element("p", { modifier: Modifier.padding({ top: 16 }) }, () => SiteLink({ href: "/guide/changing", modifier: textLink }, () => Text("How to change all of these")));
      });
    });
  });
};
export default TokensPage;

const line = Modifier.css({ "border-top": `1px solid ${Colors.outline}` });

const Section = (title: string, text: Inline[], content: Content) => {
  Element("section", {}, () => {
    Heading({ id: idOf(title), level: 2, text: title });
    Element("p", { modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 8, bottom: 20 }).css({ "font-size": Type.body.fontSize, "line-height": Type.body.lineHeight }) }, () => InlineText(text));
    content();
  });
};

const ColorGroup = (group: { title: string; text: Inline[]; colors: { name: string; word: Inline[] }[] }, values: Record<string, ColorValue>) => {
  Element("div", { modifier: Modifier.padding({ bottom: 32 }) }, () => {
    Text(group.title, { as: "h3", style: Type.part });
    Element("p", { modifier: Modifier.color(Colors.muted).padding({ top: 2, bottom: 12 }) }, () => InlineText(group.text));
    Element("ul", {}, () => {
      for (const { name, word } of group.colors) key(name, () => ColorRow(name, word, values[name]));
    });
  });
};

const ColorRow = (name: string, word: Inline[], value: ColorValue) => {
  const color = Colors[name as keyof typeof Colors];
  Element("li", { modifier: line.padding({ vertical: 8 }).css({ display: "grid", "grid-template-columns": "76px minmax(0, 1fr)", gap: "2px 16px", "align-items": "center" }).md((m) => m.css({ "grid-template-columns": "76px 12.5rem minmax(0, 1fr)" })) }, () => {
    // Light and dark next to each other, whatever the page is.
    Element("span", { attrs: { "aria-hidden": "true" }, modifier: Modifier.css({ display: "flex", overflow: "hidden", "grid-row": "span 2" }).height(40).borderRadius(Shapes.extraSmall).border(1, Colors.outline).md((m) => m.css({ "grid-row": "auto" })) }, () => {
      for (const mode of ["light", "dark"] as const) key(mode, () => ComposeUiTheme({ mode }, () => Element("span", { modifier: Modifier.css({ flex: "1" }).background(color) })));
    });
    Element("div", {}, () => {
      Text(name, { fontFamily: MONO, fontSize: "0.8125rem", fontWeight: 600, modifier: Modifier.css({ display: "block" }) });
      Text(value.from ? `from ${value.from}` : value.light === value.dark ? value.light : `${value.light} / ${value.dark}`, { fontFamily: MONO, fontSize: "0.8125rem", color: Colors.muted });
    });
    Element("span", { modifier: Modifier.css({ "font-size": Type.ui.fontSize, "line-height": "1.45" }) }, () => InlineText(word));
  });
};

const Samples = (values: [string, string][], from: string, draw: (name: string) => void) => {
  Grid({ minColumnWidth: 132, gap: 20 }, () => {
    for (const [name, value] of values) key(name, () => Column({ horizontalAlignment: "stretch", modifier: Modifier.css({ gap: "6px", "justify-content": "end" }) }, () => {
      draw(name);
      Text(`${from}.${name}`, { fontFamily: MONO, fontSize: "0.8125rem", fontWeight: 600, modifier: Modifier.css({ "overflow-wrap": "anywhere" }) });
      if (!value.includes("light-dark")) Text(value, { fontFamily: MONO, fontSize: "0.8125rem", color: Colors.muted });
    }));
  });
};

const Densities = () => {
  for (const density of ["comfortable", "compact"] as const) key(density, () => ComposeUiTheme({ density }, () => {
    Card({ modifier: Modifier.margin({ bottom: 20 }) }, () => {
      Row({ modifier: Modifier.css({ gap: "10px", "align-items": "center" }) }, () => {
        Button({ onClick: () => {} }, () => Text(density === "compact" ? "Compact" : "Normal"));
        Button({ variant: "outlined", size: "small", onClick: () => {} }, () => Text("Small"));
      });
    });
  }));
};

/** Moves from one side to the other and back while the pointer or the focus is on it. */
const Mover = (name: keyof typeof Motion) => {
  const isEasing = name === "standard" || name === "emphasized";
  Element("button", {
    attrs: { type: "button", "aria-label": `Show Motion.${name}` },
    modifier: Modifier.width(140).height(44).background(Colors.tray).borderRadius(Shapes.small).padding(6).css({ border: "0", cursor: "pointer", "flex-shrink": "0", display: "flex" })
      .css({ "justify-content": "flex-start", "--x": "0px" }).active((m) => m.css({ "--x": "96px" })),
  }, () => Element("span", {
    modifier: Modifier.size(32).background(Colors.primary).borderRadius(Shapes.extraSmall)
      .css({ translate: "var(--x) 0", transition: isEasing ? `translate 600ms ${Motion[name]}` : `translate ${Motion[name]} ${Motion.standard}` }),
  }));
};
