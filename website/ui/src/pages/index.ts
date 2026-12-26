import {
  Arrangement, Box, Column, Element, Grid, Link, Modifier, Row, key, mix, mutableStateOf, remember, type Content, type PageMeta, type PageProps,
} from "compose-typescript";
import {
  Button, Card, Colors, ComposeUiTheme, DropdownMenu, DropdownMenuItem, LinkButton, Shapes, Switch, Text, TextField, Typography, classicLook, type ComposeUiThemeProps,
} from "compose-typescript/ui";
import { Code, CodeHeader, codeFrame } from "../../../shared/article/code-block.ts";
import { InlineText, textLink } from "../../../shared/article/inline.ts";
import { SiteLink } from "../../../shared/article/site-link.ts";
import { highlight } from "../../../shared/content/highlight.ts";
import { parseInline } from "../../../shared/content/markdown.ts";
import { Type, Width } from "../../../shared/theme.ts";
import { SECTIONS } from "../navigation.ts";

const FIRST = `import { Button, Text, TextField } from "compose-typescript/ui";

TextField({ label: "Name", value: name, onValueChange: setName });
Button({ onClick: save }, () => Text("Save"));`;

export const load = () => ({
  first: highlight(FIRST, "ts"),
  start: parseInline("It comes with [compose-typescript](framework:/), so there is nothing else to install. Every component starts with HTML that works before any script runs. An app downloads only the ones that it uses."),
});

export const meta: PageMeta = {
  title: "Compose UI for compose-typescript, a design system where height says what can be pressed",
  description: "Components for forms, tables, dates, menus, and media in TypeScript. Every one of them can be changed, for a whole app, a part of a page, or one by one.",
};

const HomePage = ({ data }: PageProps<typeof load>) => {
  Column({
    modifier: Modifier.fillMaxWidth().widthIn({ max: Width.home }).margin({ horizontal: "auto" }).padding({ horizontal: 20, top: 44, bottom: 80 }).md((m) => m.padding({ horizontal: 40, top: 76 })),
    horizontalAlignment: "stretch",
  }, () => {
    Text("What you can press stands out", { as: "h1", style: Type.display, modifier: Modifier.widthIn({ max: "44rem" }).css({ "text-wrap": "balance" }) });
    Text(
      "Compose UI is the design system of compose-typescript. Its look is called Relief: height tells what a thing does, so nobody has to guess what is a button.",
      { as: "p", style: Type.lead, color: Colors.muted, modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 18, bottom: 26 }).css({ "text-wrap": "pretty" }) },
    );
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      LinkButton({ href: "/guide/getting-started" }, () => Text("Get started"));
      LinkButton({ href: "/components", variant: "outlined" }, () => Text("All components"));
    });
    Heights();
    Section("One theme changes all of it", "The same three components in four themes. Only values are different, such as the accent, the corners, and the heights.", () => {
      Themes();
      Element("p", { modifier: Modifier.padding({ top: 20 }) }, () => Link({ href: "/theme", modifier: textLink }, () => Text("Try a theme of your own")));
    });
    Section("Use it", undefined, () => {
      Element("div", { modifier: Modifier.css({ display: "grid", gap: "28px", "align-items": "start", "grid-template-columns": "minmax(0, 1fr)" }).lg((m) => m.css({ "grid-template-columns": "minmax(0, 1fr) minmax(0, 1.6fr)" })) }, () => {
        Element("p", { modifier: Modifier.css({ "font-size": Type.body.fontSize, "line-height": Type.body.lineHeight, "text-wrap": "pretty" }) }, () => InlineText(data.start));
        Element("figure", { modifier: codeFrame }, () => {
          CodeHeader("A field and a key", data.first, "the example");
          Code(data.first, "A field and a key");
        });
      });
    });
    Section("What there is", undefined, Index);
  });
};
export default HomePage;

const Section = (title: string, text: string | undefined, content: Content) => {
  Element("section", { modifier: Modifier.margin({ top: 88 }) }, () => {
    Text(title, { as: "h2", style: Type.section });
    if (text) Text(text, { as: "p", style: Type.body, color: Colors.muted, modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 6 }) });
    Element("div", { modifier: Modifier.padding({ top: 22 }) }, content);
  });
};

const GROUND = mix(Colors.onSurface, 13, Colors.background);

/** The four heights from the side. The ground goes on from one to the next. */
const Profile = (kind: "key" | "plate" | "well" | "floating") => {
  const rect = (x: number, y: number, width: number, height: number, rx: number, look: string, modifier: typeof Modifier = Modifier) =>
    Element("rect", { attrs: { x, y, width, height, rx }, modifier: modifier.css({ fill: look }) });
  Element("svg", { attrs: { viewBox: "0 0 240 120", "aria-hidden": "true" }, modifier: Modifier.fillMaxWidth().css({ display: "block", "forced-color-adjust": "none" }) }, () => {
    if (kind === "floating") Element("ellipse", { attrs: { cx: 120, cy: 86, rx: 64, ry: 5 }, modifier: Modifier.css({ fill: "rgb(0 0 0 / 0.28)", filter: "blur(4px)" }) });
    Element("path", {
      attrs: { d: kind === "well" ? "M-1 84H46q6 0 6 6v10q0 8 8 8h120q8 0 8-8V90q0-6 6-6h47v37H-1z" : "M-1 84h242v37H-1z" }, modifier: Modifier.css({ fill: GROUND }),
    });
    if (kind === "key") {
      rect(56, 56, 128, 28, 9, Colors.primaryEdge);
      rect(56, 42, 128, 28, 9, Colors.primary);
    }
    if (kind === "plate") rect(34, 76, 172, 8, 3, Colors.surface);
    if (kind === "well") {
      rect(60, 98, 120, 9, 4, Colors.well);
    }
    if (kind === "floating") {
      rect(50, 26, 140, 22, 8, Colors.keyEdge);
      rect(50, 22, 140, 22, 8, Colors.surfaceRaised);
    }
  });
};

const Heights = () => {
  const name = remember(() => mutableStateOf(""));
  const presses = remember(() => mutableStateOf(0));
  const isOpen = remember(() => mutableStateOf(false));
  const cells = [
    { kind: "key", title: "A key stands out", text: "It does something when you press it, and goes down.", show: () => {
      Button({ onClick: () => presses.value++ }, () => Text(presses.value ? `Pressed ${presses.value} times` : "Press me"));
    } },
    { kind: "plate", title: "A plate lies flat", text: "It holds other things. It has no side, so nobody tries to press it.", show: () => {
      Card({ modifier: Modifier.fillMaxWidth() }, () => Text("Ferry to the island", { style: Typography.titleSmall }));
    } },
    { kind: "well", title: "A well is sunken", text: "It takes something in: text, a choice, a file.", show: () => {
      TextField({ label: "Your name", hideLabel: true, placeholder: "Your name", value: name.value, onValueChange: (text) => { name.value = text; }, modifier: Modifier.fillMaxWidth() });
    } },
    { kind: "floating", title: "A menu floats", text: "It lies above the page for a while, with a shadow.", show: () => {
      Box(() => {
        Button({ variant: "outlined", onClick: () => { isOpen.value = !isOpen.value; }, modifier: Modifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }) }, () => Text("Open a menu"));
        DropdownMenu({ label: "Example", expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; } }, () => {
          for (const label of ["Copy", "Move", "Delete"]) key(label, () => DropdownMenuItem({ onClick: () => { isOpen.value = false; } }, () => Text(label)));
        });
      });
    } },
  ] as const;
  Element("section", { attrs: { "aria-label": "Four heights" }, modifier: Modifier.margin({ top: 56 }) }, () => {
    Element("ul", { modifier: Modifier.css({ display: "grid", "grid-template-columns": "minmax(0, 1fr)", "row-gap": "36px" }).sm((m) => m.css({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" })).lg((m) => m.css({ "grid-template-columns": "repeat(4, minmax(0, 1fr))" })) }, () => {
      for (const { kind, title, text, show } of cells) key(kind, () => Element("li", { modifier: Modifier.css({ display: "flex", "flex-direction": "column" }) }, () => {
        Profile(kind);
        Column({ modifier: Modifier.weight(1).fillMaxWidth().padding({ top: 14 }).sm((m) => m.padding({ right: 24 })), horizontalAlignment: "stretch" }, () => {
          Text(title, { as: "h2", style: Type.part });
          Text(text, { as: "p", style: Type.ui, color: Colors.muted, modifier: Modifier.padding({ top: 4, bottom: 16 }) });
          Element("div", { modifier: Modifier.margin({ top: "auto" }) }, show);
        });
      }));
    });
  });
};

const THEMES: { title: string; theme: ComposeUiThemeProps }[] = [
  { title: "As it comes", theme: {} },
  { title: "Teal, square, compact", theme: { colors: { primary: "teal" }, corners: { extraSmall: 0, small: 0, medium: 0 }, density: "compact" } },
  { title: "Dark, gold, round", theme: { mode: "dark", colors: { primary: "gold" }, corners: { extraSmall: 12, small: 22, medium: 26 } } },
  { title: "The look of version 0.1", theme: classicLook },
];

const Themes = () => {
  Grid({ columns: { base: 1, sm: 2, lg: 4 }, gap: 16 }, () => {
    for (const { title, theme } of THEMES) key(title, () => ComposeUiTheme(theme, () => ThemeSample(title)));
  });
};
const ThemeSample = (title: string) => {
  const isOn = remember(() => mutableStateOf(true));
  const city = remember(() => mutableStateOf("Bandung"));
  Element("div", { modifier: Modifier.background(Colors.background).color(Colors.onSurface).border(1, Colors.outline).borderRadius(Shapes.large).padding(12) }, () => {
    Card({ horizontalAlignment: "stretch", modifier: Modifier.css({ gap: "14px" }) }, () => {
      Text(title, { as: "h3", style: Typography.titleSmall });
      TextField({ label: "City", value: city.value, onValueChange: (text) => { city.value = text; } });
      Switch({ label: "Return trip", checked: isOn.value, onCheckedChange: (on) => { isOn.value = on; } });
      Button({ onClick: () => {} }, () => Text("Find a ferry"));
    });
  });
};

/** The components by what they are for, as in the navigation. */
const Index = () => {
  Grid({ columns: { base: 1, sm: 2, lg: 4 }, gap: 32, modifier: Modifier.css({ "align-items": "start" }) }, () => {
    for (const section of SECTIONS.slice(2)) key(section.title, () => Element("div", {}, () => {
      Text(section.title, { as: "h3", style: Type.ui, fontWeight: 700, modifier: Modifier.padding({ bottom: 6 }) });
      Element("ul", {}, () => {
        for (const page of section.pages) if (page.path !== "/components") key(page.path, () => Element("li", { modifier: Modifier.css({ display: "flex", "min-height": "32px", "align-items": "center" }) }, () => SiteLink({ href: page.path, modifier: textLink.then(Modifier.padding({ vertical: 4 }).css({ display: "block" })) }, () => Text(page.label, { style: Type.ui }))));
      });
    }));
  });
};
