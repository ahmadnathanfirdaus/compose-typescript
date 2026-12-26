import { Arrangement, Column, Element, Link, Modifier, Row, key, renderToString, type PageMeta, type PageProps } from "compose-typescript";
import { Colors, LinkButton, Text } from "compose-typescript/ui";
import { Code, CodeHeader, codeFrame } from "../../shared/article/code-block.ts";
import { InlineText, textLink } from "../../shared/article/inline.ts";
import { highlight } from "../../shared/content/highlight.ts";
import { library } from "../library.ts";
import { parseInline } from "../../shared/content/markdown.ts";
import Counter from "../examples/home/counter.ts";
import { Type, Width } from "../../shared/theme.ts";

/** One element per line. Class names are hashes of their CSS, which say nothing to a reader. */
const readable = (html: string): string => {
  let depth = 0;
  return html.replace(/ class="[^"]*"/g, "").replace(/></g, ">\n<").split("\n").map((line) => {
    if (line.startsWith("</")) depth--;
    const indented = "  ".repeat(depth) + line;
    if (!line.startsWith("</") && !line.includes("</")) depth++;
    return indented;
  }).join("\n");
};

export const load = () => ({
  source: highlight(library.sources.example("home/counter")!.trimEnd(), "ts"),
  html: highlight(readable(renderToString(Counter).html), "html"),
  state: parseInline(
    "**Where it stands:** a prototype. Names can still change. A company website and a social network run on it, both made to try it out. " +
    "The [list of limits](/docs/browsers) says what has not been checked yet.",
  ),
});

export const meta: PageMeta = {
  title: "compose-typescript, a web framework written like Jetpack Compose",
  description: "Composables, state, and modifiers as in Jetpack Compose, in TypeScript. The result is plain HTML and CSS, exported at build time or made per request.",
};

const PARTS = [
  { href: "/docs/composables", title: "Composables, found by their name", text: "Functions with a capital letter, run again only when something they read has changed. A Vite plugin does the work of the Compose compiler." },
  { href: "/docs/pages", title: "Pages as files, with data at build time", text: "Every file in the pages folder is a page. It is exported to HTML, made per request, or rendered in the browser; each page can choose." },
  { href: "/components", title: "Components as semantic HTML, with or without a look", text: "Buttons, fields, dialogs, tables, lists, calendars, and players: in Compose UI, in Compose Material, or drawn by yourself. They work from the keyboard and bring almost no words of their own, because they do not know your language." },
  { href: "/docs/compose", title: "What is not like Compose", text: "State has a .value, modifiers have no order, and there is no canvas underneath. One page lists the differences." },
];

const HomePage = ({ data }: PageProps<typeof load>) => {
  Column({
    modifier: Modifier.fillMaxWidth().widthIn({ max: Width.home }).margin({ horizontal: "auto" }).padding({ horizontal: 20, top: 48, bottom: 80 }).md((m) => m.padding({ horizontal: 40, top: 88 })),
    horizontalAlignment: "stretch",
  }, () => {
    Text("Write it like Jetpack Compose, get plain HTML", { as: "h1", style: Type.display, modifier: Modifier.widthIn({ max: "46rem" }).css({ "text-wrap": "balance" }) });
    Text(
      "compose-typescript is a web framework in TypeScript. Interfaces are functions that call other functions, with state, remember, and modifiers as you know them from Android. What visitors get is HTML and CSS that can be read, searched, and printed.",
      { as: "p", style: Type.lead, color: Colors.muted, modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 20, bottom: 28 }).css({ "text-wrap": "pretty" }) },
    );
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      LinkButton({ href: "/docs/getting-started" }, () => Text("Set up a project"));
      LinkButton({ href: "/docs/compose", variant: "text" }, () => Text("I know Compose already"));
    });
    Comparison(data.source, data.html);
    Element("p", { modifier: Modifier.widthIn({ max: Width.measure }).css({ "font-family": Type.body.fontFamily, "font-size": Type.body.fontSize, "line-height": "1.65" }) }, () => InlineText(data.state));
    Parts();
  });
};
export default HomePage;

type Tokens = ReturnType<typeof highlight>;

/** The same thing three times: what is written, what runs, and what is sent to the visitor. */
const Comparison = (source: Tokens, html: Tokens) => {
  Element("section", {
    attrs: { "aria-label": "One example, three ways" },
    modifier: Modifier.fillMaxWidth().margin({ top: 56, bottom: 48 }).css({ display: "grid", gap: "16px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "stretch" })
      .lg((m) => m.css({ "grid-template-columns": "minmax(0, 1.35fr) minmax(0, 1fr)" })),
  }, () => {
    Element("figure", { modifier: codeFrame.lg((m) => m.css({ "grid-row": "span 2" })) }, () => {
      CodeHeader("What you write", source, "the source");
      Code(source, "What you write");
    });
    Element("figure", { modifier: codeFrame.background(Colors.surface) }, () => {
      Caption("What runs");
      Element("div", { modifier: Modifier.padding(24) }, () => Counter());
    });
    Element("figure", { modifier: codeFrame }, () => {
      CodeHeader("What is sent, without class names", html, "the HTML");
      Code(html, "What is sent");
    });
  });
};
const Caption = (text: string) => {
  Text(text, {
    as: "figcaption", fontFamily: Type.code.fontFamily, fontSize: "0.8125rem", color: Colors.muted,
    modifier: Modifier.padding({ horizontal: 16 }).heightIn({ min: 44 }).css({ display: "flex", "align-items": "center", "border-bottom": `1px solid ${Colors.outline}` }),
  });
};

const Parts = () => {
  Element("ul", { modifier: Modifier.fillMaxWidth().margin({ top: 64 }).css({ "border-top": `1px solid ${Colors.outline}` }) }, () => {
    for (const { href, title, text } of PARTS) key(href, () => {
      Element("li", {
        modifier: Modifier.padding({ vertical: 22 }).css({ display: "grid", gap: "4px 40px", "border-bottom": `1px solid ${Colors.outline}` }).lg((m) => m.css({ "grid-template-columns": "minmax(0, 1fr) minmax(0, 1.35fr)" })),
      }, () => {
        Link({ href, modifier: textLink }, () => Text(title, { as: "span", style: Type.part }));
        Text(text, { as: "p", style: Type.body, modifier: Modifier.widthIn({ max: Width.measure }) });
      });
    });
  });
};
