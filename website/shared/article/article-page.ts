import { Arrangement, Column, Element, Grid, Link, Modifier, Row, visibleIn, type Content, type ModifierChain } from "compose-typescript";
import { Text } from "../text.ts";
import { outlineOf, type Article, type OutlineItem } from "../content/blocks.ts";
import type { PageLink } from "../navigation.ts";
import { LocalSite, neighboursOf } from "../site.ts";
import { Corners, DocsColors, Type, Width } from "../theme.ts";
import { ArticleBlocks } from "./blocks.ts";
import { FoldMark } from "./fold-mark.ts";
import { Outline } from "./outline.ts";

const gutter = { horizontal: 20, top: 32, bottom: 72 };

export interface PageColumnProps {
  title: string;
  description: string;
  /** Its headings, for a page that is long enough to need a list of them. */
  outline?: readonly OutlineItem[];
}
/** The title of a page and what is below it, in the way of the site. */
export const PageColumn = (p: PageColumnProps, content: Content) => {
  const { Page } = LocalSite.current;
  Page(p, content);
};

/** The headings, folded, for screens without room for them next to the text. */
export const FoldedOutline = ({ outline, modifier }: { outline: readonly OutlineItem[]; modifier: ModifierChain }) => {
  Element("details", { modifier: Modifier.fillMaxWidth().widthIn({ max: Width.measure }).margin({ bottom: 32 }).border(1, DocsColors.line).borderRadius(Corners.small).then(modifier) }, () => {
    Element("summary", { modifier: Modifier.padding({ horizontal: 16, vertical: 12 }).css({ display: "flex", "align-items": "center", "justify-content": "space-between" }) }, () => {
      Text("On this page", { style: Type.ui, fontWeight: 600 });
      FoldMark();
    });
    Element("div", { modifier: Modifier.padding({ horizontal: 16, bottom: 12 }) }, () => Outline(outline, { isFolded: true }));
  });
};

/** The one of the framework and of Compose UI. The outline only fits next to it on wide screens; elsewhere it folds open below the title. */
export const PlainPage = ({ title, description, outline = [] }: PageColumnProps, content: Content) => {
  const hasOutline = outline.length > 1;
  Row({ modifier: Modifier.fillMaxWidth().css({ gap: "32px" }) }, () => {
    Column({
      as: "article", modifier: Modifier.weight(1).padding(gutter).md((m) => m.padding({ horizontal: 40, top: 48 })).xl((m) => m.padding({ right: 0 })),
      horizontalAlignment: "stretch",
    }, () => {
      Text(title, { as: "h1", style: Type.page });
      Text(description, { as: "p", style: Type.lead, color: DocsColors.quiet, modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 12, bottom: 36 }).css({ "text-wrap": "pretty" }) });
      if (hasOutline) FoldedOutline({ outline, modifier: Modifier.xl((m) => m.css({ display: "none" })) });
      content();
    });
    if (outline.length) Element("aside", { modifier: visibleIn({ from: "xl", display: "block" }).width(Width.outline).css({ "flex-shrink": "0", "align-self": "stretch" }).padding({ right: 16 }) }, () => Outline(outline));
  });
};

export const ArticlePage = (path: string, article: Article) => {
  PageColumn({ title: article.title, description: article.description, outline: outlineOf(article.blocks) }, () => {
    ArticleBlocks(article.blocks);
    Neighbours(path);
  });
};

const Neighbours = (path: string) => {
  const { previous, next } = neighboursOf(LocalSite.current.sections, path);
  Grid({
    as: "nav", columns: { base: 1, sm: 2 }, gap: 12,
    modifier: Modifier.widthIn({ max: Width.figure }).margin({ top: 72 }).semantics("Previous and next page"),
  }, () => {
    if (previous) Neighbour("Previous", previous, "start");
    if (next) Neighbour("Next", next, "end");
  });
};
const Neighbour = (label: string, page: PageLink, side: "start" | "end") => {
  Link({
    href: page.path,
    modifier: Modifier.color(DocsColors.text).padding({ horizontal: 16, vertical: 12 }).border(1, DocsColors.line).borderRadius(Corners.small)
      .css({ "text-decoration": "none", "grid-column": "auto" }).sm((m) => m.css({ "text-align": side, "grid-column": side === "end" ? "2" : "1" }))
      .hover((m) => m.css({ "border-color": DocsColors.accent })),
  }, () => {
    Column({ as: "span", horizontalAlignment: "stretch", verticalArrangement: Arrangement.spacedBy(2) }, () => {
      Text(label, { style: Type.small, color: DocsColors.quiet });
      Text(page.label, { style: Type.ui, fontWeight: 600 });
    });
  });
};
