import { Column, Element, Modifier, key, type ModifierChain } from "compose-typescript";
import type { Block, DocBlock, Inline } from "../content/blocks.ts";
import { Corners, DocsColors, Type, Width } from "../theme.ts";
import { Advice } from "./advice.ts";
import { CodeBlock } from "./code-block.ts";
import { ComponentDetails } from "./component-reference.ts";
import { LiveExample } from "./example.ts";
import { Heading } from "./heading.ts";
import { InlineText } from "./inline.ts";
import { Looks } from "./looks.ts";
import { Moved } from "./moved.ts";

/** Text stays at a width that is easy to read; code, tables, and examples may be wider. */
const prose: ModifierChain = Modifier.widthIn({ max: Width.measure })
  .css({ "font-family": Type.body.fontFamily, "font-size": Type.body.fontSize, "line-height": Type.body.lineHeight, "text-wrap": "pretty", "overflow-wrap": "break-word" });

const Paragraph = (content: readonly Inline[]) => Element("p", { modifier: prose }, () => InlineText(content));

/** Space above belongs to what comes next: much above a heading, little below it. */
const spaceAbove = (block: Block, before?: Block): number => {
  if (!before) return 0;
  if (block.kind === "heading") return block.level === 2 ? 56 : 36;
  if (block.kind === "component") return 36;
  if (before.kind === "heading") return 12;
  return block.kind === "text" && before.kind === "text" ? 16 : 20;
};

export const DocBlocks = (blocks: readonly DocBlock[]) => {
  blocks.forEach((block, i) => key(i, () => {
    if (block.kind === "text") Paragraph(block.content);
    else CodeBlock(block);
  }));
};

export const ArticleBlocks = (blocks: readonly Block[]) => {
  Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: Width.figure }), horizontalAlignment: "stretch" }, () => {
    blocks.forEach((block, i) => key(i, () => {
      Element("div", { modifier: Modifier.padding({ top: spaceAbove(block, blocks[i - 1]) }).css({ "min-width": "0" }) }, () => ArticleBlock(block));
    }));
  });
};

const ArticleBlock = (block: Block) => {
  switch (block.kind) {
    case "heading": return Heading(block);
    case "text": return Paragraph(block.content);
    case "code": return CodeBlock(block);
    case "note": return Note(block.content);
    case "list": return List(block.isOrdered, block.items);
    case "table": return SimpleTable(block.head, block.rows);
    case "example": return LiveExample(block.id, block.tokens);
    case "advice": return Advice(block.dos, block.donts);
    case "looks": return Looks(block.looks);
    case "moved": return Moved(block.components);
    case "component": return ComponentDetails(block.id, block.component);
  }
};

/** Something that goes wrong easily. Set apart by its background, because it interrupts the text. */
const Note = (content: readonly Inline[]) => {
  Element("div", {
    modifier: prose.background(DocsColors.soft).padding({ horizontal: 18, vertical: 14 }).borderRadius(Corners.small).css({ "font-size": "1rem" }),
  }, () => Element("p", {}, () => InlineText(content)));
};

const List = (isOrdered: boolean, items: readonly Inline[][]) => {
  Element(isOrdered ? "ol" : "ul", {
    modifier: prose.css({ display: "grid", gap: "8px", "list-style-type": isOrdered ? "decimal" : "disc" }).padding({ left: "1.35em" }),
  }, () => items.forEach((item, i) => key(i, () => Element("li", { modifier: Modifier.padding({ left: "0.2em" }) }, () => InlineText(item)))));
};

const line = `1px solid ${DocsColors.line}`;
const cell = Modifier.padding({ vertical: 9, right: 20, left: 0 }).css({ "text-align": "start", "vertical-align": "top", "border-bottom": line, "min-width": "7rem" });

/** Where there is room, a name in the first column is not broken in the middle. */
const firstCell = cell.md((m) => m.css({ "--code-wrap": "break-word" }));

const SimpleTable = (head: readonly Inline[][], rows: readonly Inline[][][]) => {
  Element("div", {
    attrs: { tabindex: 0, role: "group", "aria-label": "Table" },
    modifier: Modifier.fillMaxWidth().horizontalScroll(),
  }, () => {
    Element("table", { modifier: Modifier.css({ "font-size": Type.ui.fontSize, "line-height": "1.5", "border-top": line }) }, () => {
      Element("thead", {}, () => Element("tr", {}, () => {
        head.forEach((content, i) => key(i, () => Element("th", { attrs: { scope: "col" }, modifier: cell.css({ "font-weight": "600" }) }, () => InlineText(content))));
      }));
      Element("tbody", {}, () => {
        rows.forEach((row, y) => key(y, () => Element("tr", {}, () => {
          row.forEach((content, x) => key(x, () => Element(x ? "td" : "th", { attrs: x ? {} : { scope: "row" }, modifier: (x ? cell : firstCell).css({ "font-weight": x ? "400" : "500" }) }, () => InlineText(content))));
        })));
      });
    });
  });
};
