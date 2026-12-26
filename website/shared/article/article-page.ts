import { Arrangement, Column, Element, Grid, Link, Modifier, Row, visibleIn, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { outlineOf, type Article } from "../content/blocks.ts";
import type { PageLink } from "../navigation.ts";
import { LocalSite, neighboursOf } from "../site.ts";
import { Corners, Type, Width } from "../theme.ts";
import { ArticleBlocks } from "./blocks.ts";
import { FoldMark } from "./fold-mark.ts";
import { Outline } from "./outline.ts";

const gutter = { horizontal: 20, top: 32, bottom: 72 };

/** The column of a page. The outline only fits next to it on wide screens; elsewhere it folds open below the title. */
export const PageColumn = (p: { title: string; description: string; aside?: Content; folded?: Content }, content: Content) => {
  Row({ modifier: Modifier.fillMaxWidth().css({ gap: "32px" }) }, () => {
    Column({
      as: "article", modifier: Modifier.weight(1).padding(gutter).md((m) => m.padding({ horizontal: 40, top: 48 })).xl((m) => m.padding({ right: 0 })),
      horizontalAlignment: "stretch",
    }, () => {
      Text(p.title, { as: "h1", style: Type.page });
      Text(p.description, { as: "p", style: Type.lead, color: Colors.muted, modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 12, bottom: 36 }).css({ "text-wrap": "pretty" }) });
      p.folded?.();
      content();
    });
    p.aside?.();
  });
};

export const ArticlePage = (path: string, article: Article) => {
  const outline = outlineOf(article.blocks);
  PageColumn({
    title: article.title, description: article.description,
    aside: () => {
      Element("aside", { modifier: visibleIn({ from: "xl", display: "block" }).width(Width.outline).css({ "flex-shrink": "0", "align-self": "stretch" }).padding({ right: 16 }) }, () => Outline(outline));
    },
    folded: () => {
      if (outline.length < 2) return;
      Element("details", { modifier: Modifier.fillMaxWidth().widthIn({ max: Width.measure }).margin({ bottom: 32 }).border(1, Colors.outline).borderRadius(Corners.small).xl((m) => m.css({ display: "none" })) }, () => {
        Element("summary", { modifier: Modifier.padding({ horizontal: 16, vertical: 12 }).css({ display: "flex", "align-items": "center", "justify-content": "space-between" }) }, () => {
          Text("On this page", { style: Type.ui, fontWeight: 600 });
          FoldMark();
        });
        Element("div", { modifier: Modifier.padding({ horizontal: 16, bottom: 12 }) }, () => Outline(outline, { isFolded: true }));
      });
    },
  }, () => {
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
    modifier: Modifier.color(Colors.onSurface).padding({ horizontal: 16, vertical: 12 }).border(1, Colors.outline).borderRadius(Corners.small)
      .css({ "text-decoration": "none", "grid-column": "auto" }).sm((m) => m.css({ "text-align": side, "grid-column": side === "end" ? "2" : "1" }))
      .hover((m) => m.css({ "border-color": Colors.primary })),
  }, () => {
    Column({ as: "span", horizontalAlignment: "stretch", verticalArrangement: Arrangement.spacedBy(2) }, () => {
      Text(label, { style: Type.small, color: Colors.muted });
      Text(page.label, { style: Type.ui, fontWeight: 600 });
    });
  });
};
