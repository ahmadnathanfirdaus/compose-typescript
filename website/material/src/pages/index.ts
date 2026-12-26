import { Element, Grid, Modifier, key, type Content, type PageMeta, type PageProps } from "compose-typescript";
import { Button, Link, Stack, Typography } from "compose-typescript/material";
import { Code, CodeHeader, codeFrame } from "../../../shared/article/code-block.ts";
import { InlineText } from "../../../shared/article/inline.ts";
import { highlight } from "../../../shared/content/highlight.ts";
import { parseInline } from "../../../shared/content/markdown.ts";
import { Text } from "../../../shared/text.ts";
import { DocsColors, Type, Width } from "../../../shared/theme.ts";
import { Heights } from "../home/heights.ts";
import { RepairDay } from "../home/repair-day.ts";
import { Themes } from "../home/themes.ts";
import { TitleBand, gutters } from "../layout/material-page.ts";
import { SECTIONS } from "../navigation.ts";
import { Band } from "../theme.ts";

const FIRST = `import { Button, TextField, Typography } from "compose-typescript/material";

TextField({ label: "Name", value: name, onValueChange: setName });
Button({ variant: "contained", onClick: save }, () => Typography("Save"));`;

export const load = () => ({
  first: highlight(FIRST, "ts"),
  start: parseInline("It is a part of [compose-typescript](framework:/), so there is nothing else to install. The HTML is there before any script runs, and an app downloads only the components that it uses."),
  known: parseInline("Do you know Material UI for React? Names, variants, and default values are the same. [One page](/guide/from-material-ui) says what is called differently."),
});

export const meta: PageMeta = {
  title: "Compose Material for compose-typescript, the components of Material Design",
  description: "App bars, fields, dialogs, tables, dates, and charts of Material Design for compose-typescript, with a theme for light and dark that changes all of them at once.",
};

const inner = Modifier.fillMaxWidth().css({ "max-width": Width.home, "margin-inline": "auto", "box-sizing": "border-box" });

const HomePage = ({ data }: PageProps<typeof load>) => {
  Hero();
  Element("div", { modifier: inner.then(gutters).css({ display: "grid", "grid-template-columns": "minmax(0, 1fr)", gap: "96px", "padding-block": "72px 96px" }) }, () => {
    Section("Height says what comes first", "Every sheet of paper has a height. Move the slider, and see what lies that high.", Heights);
    Section("One theme changes all of it", "The same three components in four themes. Only values are different, such as a color, the corners, and the density.", () => {
      Themes();
      Element("p", { modifier: Modifier.padding({ top: 24 }) }, () => Link({ href: "/theme" }, () => Typography("Try a theme of your own")));
    });
    Section("Use it", undefined, () => {
      Element("div", { modifier: Modifier.css({ display: "grid", gap: "32px", "align-items": "start", "grid-template-columns": "minmax(0, 1fr)" }).md((m) => m.css({ "grid-template-columns": "minmax(0, 1fr) minmax(0, 1.5fr)" })) }, () => {
        Stack({ spacing: 2 }, () => {
          for (const text of [data.start, data.known]) key(text === data.start, () => Element("p", { modifier: Modifier.css({ "font-size": Type.body.fontSize, "line-height": Type.body.lineHeight, "text-wrap": "pretty" }) }, () => InlineText(text)));
        });
        Element("figure", { modifier: codeFrame }, () => {
          CodeHeader("A field and a button", data.first, "the example");
          Code(data.first, "A field and a button");
        });
      });
    });
    Section("What there is", undefined, Index);
  });
};
export default HomePage;

/** The band goes behind half of the example, so the sheet with the example lies on both. */
const Hero = () => {
  Element("div", { modifier: Modifier.css({ position: "relative" }) }, () => {
    TitleBand(() => Element("div", { modifier: Modifier.height(200) }), Modifier.css({ position: "absolute", inset: "0 0 160px", height: "auto" }));
    Element("div", { modifier: inner.then(gutters).css({ position: "relative", display: "grid", gap: "40px", "grid-template-columns": "minmax(0, 1fr)", "padding-block": "40px 0" }).md((m) => m.css({ "grid-template-columns": "minmax(0, 1.1fr) minmax(0, 1fr)", gap: "56px", "padding-block": "64px 0" })) }, () => {
      Element("div", { modifier: Modifier.color(Band.content) }, () => {
        Text("Material Design, written like Compose", { as: "h1", style: Type.display, modifier: Modifier.css({ "text-wrap": "balance" }) });
        Text("Compose Material is a design system for compose-typescript: sheets of paper, clear colors, and an answer to every press. The small app on this page is made with it, and works.", {
          as: "p", style: Type.lead, color: Band.quiet, modifier: Modifier.padding({ top: 16, bottom: 32 }).widthIn({ max: "32rem" }).css({ "text-wrap": "pretty" }),
        });
        Stack({ direction: "row", spacing: 2, wrap: true }, () => {
          Button({ href: "/guide/getting-started", variant: "contained", size: "large", colors: { container: Band.content, content: Band.container } }, () => Typography("Get started"));
          Button({ href: "/components", variant: "outlined", size: "large", color: "inherit" }, () => Typography("All components"));
        });
      });
      RepairDay();
    });
  });
};

const Section = (title: string, text: string | undefined, content: Content) => {
  Element("section", {}, () => {
    Text(title, { as: "h2", style: Type.section });
    if (text) Text(text, { as: "p", style: Type.body, color: DocsColors.quiet, modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 4 }) });
    Element("div", { modifier: Modifier.padding({ top: 28 }) }, content);
  });
};

/** The pages by what they are about, as in the navigation. */
const Index = () => {
  Grid({ columns: { base: 1, sm: 2, lg: 4 }, gap: 32, modifier: Modifier.css({ "align-items": "start" }) }, () => {
    for (const section of SECTIONS) key(section.title, () => Element("div", {}, () => {
      Text(section.title, { as: "h3", style: Type.ui, fontWeight: 500, modifier: Modifier.padding({ bottom: 4 }) });
      Element("ul", {}, () => {
        for (const page of section.pages) key(page.path, () => Element("li", { modifier: Modifier.css({ display: "flex", "min-height": "32px", "align-items": "center" }) }, () => Link({ href: page.path, underline: "hover", modifier: Modifier.padding({ vertical: 4 }) }, () => Typography(page.label))));
      });
    }));
  });
};
